import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { and, asc, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { account, desks, session, user } from "@/db/schema";
import type {
  CreateEmployeeInput,
  Role,
  UpdateEmployeeInput,
} from "./schemas";

export type EmployeeError =
  | "usernameTaken"
  | "deskTaken"
  | "selfLockout"
  | "notFound"
  | "unknown";

export type ServiceResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: EmployeeError };

export interface Employee {
  id: string;
  name: string;
  username: string;
  position: string;
  department: string;
  role: Role;
  isActive: boolean;
  deskId: string | null;
  deskCode: string | null;
}

export interface DeskOption {
  id: string;
  code: string;
  pcCode: string | null;
  occupiedBy: string | null;
}

const employeeColumns = {
  id: user.id,
  name: user.name,
  username: user.username,
  position: user.position,
  department: user.department,
  role: user.role,
  isActive: user.isActive,
  deskId: user.deskId,
  deskCode: desks.code,
};

function toEmployee(row: {
  id: string;
  name: string;
  username: string | null;
  position: string;
  department: string;
  role: Role;
  isActive: boolean;
  deskId: string | null;
  deskCode: string | null;
}): Employee {
  return { ...row, username: row.username ?? "" };
}

export async function listEmployees(): Promise<Employee[]> {
  const rows = await db
    .select(employeeColumns)
    .from(user)
    .leftJoin(desks, eq(user.deskId, desks.id))
    .orderBy(asc(user.name));
  return rows.map(toEmployee);
}

export async function getEmployee(id: string): Promise<Employee | null> {
  const rows = await db
    .select(employeeColumns)
    .from(user)
    .leftJoin(desks, eq(user.deskId, desks.id))
    .where(eq(user.id, id))
    .limit(1);
  return rows[0] ? toEmployee(rows[0]) : null;
}

export async function listDesks(): Promise<DeskOption[]> {
  return db
    .select({
      id: desks.id,
      code: desks.code,
      pcCode: desks.pcCode,
      occupiedBy: user.id,
    })
    .from(desks)
    .leftJoin(user, eq(user.deskId, desks.id))
    .orderBy(asc(desks.code));
}

async function isUsernameTaken(
  username: string,
  exceptUserId?: string,
): Promise<boolean> {
  const rows = await db
    .select({ id: user.id })
    .from(user)
    .where(
      exceptUserId
        ? and(eq(user.username, username), ne(user.id, exceptUserId))
        : eq(user.username, username),
    )
    .limit(1);
  return rows.length > 0;
}

async function isDeskTaken(
  deskId: string,
  exceptUserId?: string,
): Promise<boolean> {
  const rows = await db
    .select({ id: user.id })
    .from(user)
    .where(
      exceptUserId
        ? and(eq(user.deskId, deskId), ne(user.id, exceptUserId))
        : eq(user.deskId, deskId),
    )
    .limit(1);
  return rows.length > 0;
}

/** Превращает ошибку уникальности из базы в понятный код (гонка двух админов). */
function mapDatabaseError(error: unknown): EmployeeError {
  const text = error instanceof Error ? `${error.message} ${String(error.cause ?? "")}` : "";
  if (text.includes("user_desk_id_unique")) return "deskTaken";
  if (text.includes("user_username_unique")) return "usernameTaken";
  return "unknown";
}

export async function createEmployee(
  input: CreateEmployeeInput,
): Promise<ServiceResult<{ id: string }>> {
  if (await isUsernameTaken(input.username)) {
    return { ok: false, error: "usernameTaken" };
  }
  if (input.deskId && (await isDeskTaken(input.deskId))) {
    return { ok: false, error: "deskTaken" };
  }

  const id = randomUUID();
  const passwordHash = await hashPassword(input.password);

  try {
    await db.transaction(async (tx) => {
      await tx.insert(user).values({
        id,
        name: input.name,
        // Better Auth требует email; вход идёт по логину, адрес служебный
        email: `${input.username}@office.local`,
        username: input.username,
        displayUsername: input.username,
        role: input.role,
        position: input.position,
        department: input.department,
        deskId: input.deskId,
        isActive: true,
      });
      await tx.insert(account).values({
        id: randomUUID(),
        accountId: id,
        providerId: "credential",
        userId: id,
        password: passwordHash,
      });
    });
  } catch (error: unknown) {
    return { ok: false, error: mapDatabaseError(error) };
  }

  return { ok: true, data: { id } };
}

export async function updateEmployee(
  id: string,
  input: UpdateEmployeeInput,
  actorId: string,
): Promise<ServiceResult<{ id: string }>> {
  const current = await getEmployee(id);
  if (!current) return { ok: false, error: "notFound" };

  // Админ не может случайно лишить себя доступа
  if (id === actorId && (input.role !== "admin" || !input.isActive)) {
    return { ok: false, error: "selfLockout" };
  }
  if (await isUsernameTaken(input.username, id)) {
    return { ok: false, error: "usernameTaken" };
  }
  if (input.deskId && (await isDeskTaken(input.deskId, id))) {
    return { ok: false, error: "deskTaken" };
  }

  const passwordHash = input.password
    ? await hashPassword(input.password)
    : null;
  const shouldEndSessions =
    id !== actorId && (passwordHash !== null || !input.isActive);

  try {
    await db.transaction(async (tx) => {
      await tx
        .update(user)
        .set({
          name: input.name,
          username: input.username,
          displayUsername: input.username,
          email: `${input.username}@office.local`,
          role: input.role,
          position: input.position,
          department: input.department,
          deskId: input.deskId,
          isActive: input.isActive,
          updatedAt: new Date(),
        })
        .where(eq(user.id, id));

      if (passwordHash) {
        await tx
          .update(account)
          .set({ password: passwordHash, updatedAt: new Date() })
          .where(and(eq(account.userId, id), eq(account.providerId, "credential")));
      }
      if (shouldEndSessions) {
        await tx.delete(session).where(eq(session.userId, id));
      }
    });
  } catch (error: unknown) {
    return { ok: false, error: mapDatabaseError(error) };
  }

  return { ok: true, data: { id } };
}
