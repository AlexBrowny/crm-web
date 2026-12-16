import { randomUUID } from "node:crypto";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import { clients, requests, user } from "@/db/schema";
import type { CreateRequestInput, UpdateRequestInput } from "./schemas";
import {
  nextStatusForEmployee,
  REQUEST_STATUSES,
  resolveStatus,
  type RequestStatus,
} from "./workflow";

export type RequestError =
  | "notFound"
  | "clientNotFound"
  | "assigneeInvalid"
  | "assigneeRequired"
  | "forbidden"
  | "invalidTransition"
  | "unknown";

export type RequestResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: RequestError };

export interface RequestRow {
  id: string;
  description: string;
  status: RequestStatus;
  dueAt: Date | null;
  createdAt: Date;
  clientId: string;
  clientName: string;
  clientAddress: string;
  clientLat: number;
  clientLng: number;
  assigneeId: string | null;
  assigneeName: string | null;
}

export type StatusFilter = RequestStatus | "all";

export interface RequestFilter {
  status?: StatusFilter;
  /** Если задан, показываем только заявки этого сотрудника */
  assigneeId?: string;
}

const assignee = alias(user, "assignee");

const requestColumns = {
  id: requests.id,
  description: requests.description,
  status: requests.status,
  dueAt: requests.dueAt,
  createdAt: requests.createdAt,
  clientId: requests.clientId,
  clientName: clients.name,
  clientAddress: clients.address,
  clientLat: clients.lat,
  clientLng: clients.lng,
  assigneeId: requests.assigneeId,
  assigneeName: assignee.name,
};

function baseQuery() {
  return db
    .select(requestColumns)
    .from(requests)
    .innerJoin(clients, eq(requests.clientId, clients.id))
    .leftJoin(assignee, eq(requests.assigneeId, assignee.id));
}

export async function listRequests(filter: RequestFilter = {}): Promise<RequestRow[]> {
  const conditions = [];
  if (filter.status && filter.status !== "all") {
    conditions.push(eq(requests.status, filter.status));
  }
  if (filter.assigneeId) {
    conditions.push(eq(requests.assigneeId, filter.assigneeId));
  }

  return baseQuery()
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    // id второй ключ: порядок не «прыгает», если заявки созданы в одну секунду
    .orderBy(desc(requests.createdAt), asc(requests.id));
}

export async function getRequest(id: string): Promise<RequestRow | null> {
  const rows = await baseQuery().where(eq(requests.id, id)).limit(1);
  return rows[0] ?? null;
}

/** Сколько заявок в каждом статусе (для вкладок-фильтров). */
export async function countRequestsByStatus(
  assigneeId?: string,
): Promise<Record<StatusFilter, number>> {
  const rows = await db
    .select({
      status: requests.status,
      total: sql<number>`count(*)::int`,
    })
    .from(requests)
    .where(assigneeId ? eq(requests.assigneeId, assigneeId) : undefined)
    .groupBy(requests.status);

  const counts: Record<StatusFilter, number> = {
    all: 0,
    new: 0,
    assigned: 0,
    in_progress: 0,
    done: 0,
  };
  for (const row of rows) {
    counts[row.status] = row.total;
    counts.all += row.total;
  }
  return counts;
}

async function clientExists(clientId: string): Promise<boolean> {
  const rows = await db
    .select({ id: clients.id })
    .from(clients)
    .where(eq(clients.id, clientId))
    .limit(1);
  return rows.length > 0;
}

async function isActiveEmployee(userId: string): Promise<boolean> {
  const rows = await db
    .select({ id: user.id })
    .from(user)
    .where(and(eq(user.id, userId), eq(user.isActive, true)))
    .limit(1);
  return rows.length > 0;
}

/** Проверяет клиента и исполнителя; возвращает код ошибки или null. */
async function checkReferences(
  clientId: string,
  assigneeId: string | null,
): Promise<RequestError | null> {
  if (!(await clientExists(clientId))) return "clientNotFound";
  if (assigneeId && !(await isActiveEmployee(assigneeId))) return "assigneeInvalid";
  return null;
}

export async function createRequest(
  input: CreateRequestInput,
): Promise<RequestResult<{ id: string }>> {
  const referenceError = await checkReferences(input.clientId, input.assigneeId);
  if (referenceError) return { ok: false, error: referenceError };

  const resolved = resolveStatus(undefined, input.assigneeId);
  if (!resolved.ok) return { ok: false, error: resolved.error };

  const id = randomUUID();
  try {
    await db.insert(requests).values({
      id,
      clientId: input.clientId,
      description: input.description,
      assigneeId: input.assigneeId,
      dueAt: input.dueDate,
      status: resolved.status,
    });
  } catch (error: unknown) {
    process.stderr.write(`Не удалось создать заявку: ${String(error)}\n`);
    return { ok: false, error: "unknown" };
  }
  return { ok: true, data: { id } };
}

export async function updateRequest(
  id: string,
  input: UpdateRequestInput,
): Promise<RequestResult<{ id: string }>> {
  if (!(await getRequest(id))) return { ok: false, error: "notFound" };

  const referenceError = await checkReferences(input.clientId, input.assigneeId);
  if (referenceError) return { ok: false, error: referenceError };

  const resolved = resolveStatus(input.status, input.assigneeId);
  if (!resolved.ok) return { ok: false, error: resolved.error };

  try {
    await db
      .update(requests)
      .set({
        clientId: input.clientId,
        description: input.description,
        assigneeId: input.assigneeId,
        dueAt: input.dueDate,
        status: resolved.status,
        updatedAt: new Date(),
      })
      .where(eq(requests.id, id));
  } catch (error: unknown) {
    process.stderr.write(`Не удалось изменить заявку: ${String(error)}\n`);
    return { ok: false, error: "unknown" };
  }
  return { ok: true, data: { id } };
}

/** Назначить (или снять) исполнителя. Статус пересчитывается по правилам workflow. */
export async function assignRequest(
  id: string,
  assigneeId: string | null,
): Promise<RequestResult<{ status: RequestStatus }>> {
  const current = await getRequest(id);
  if (!current) return { ok: false, error: "notFound" };
  if (assigneeId && !(await isActiveEmployee(assigneeId))) {
    return { ok: false, error: "assigneeInvalid" };
  }

  const resolved = resolveStatus(current.status, assigneeId);
  if (!resolved.ok) return { ok: false, error: resolved.error };

  await db
    .update(requests)
    .set({ assigneeId, status: resolved.status, updatedAt: new Date() })
    .where(eq(requests.id, id));
  return { ok: true, data: { status: resolved.status } };
}

/** Сотрудник двигает свою заявку на следующий шаг. */
export async function advanceRequestAsEmployee(
  id: string,
  actorId: string,
): Promise<RequestResult<{ status: RequestStatus }>> {
  const current = await getRequest(id);
  if (!current) return { ok: false, error: "notFound" };
  if (current.assigneeId !== actorId) return { ok: false, error: "forbidden" };

  const next = nextStatusForEmployee(current.status);
  if (!next) return { ok: false, error: "invalidTransition" };

  await db
    .update(requests)
    .set({ status: next, updatedAt: new Date() })
    .where(eq(requests.id, id));
  return { ok: true, data: { status: next } };
}

export { REQUEST_STATUSES };
