import { randomUUID } from "node:crypto";
import { and, asc, eq, isNotNull } from "drizzle-orm";
import { db } from "@/db";
import { desks, officePlan, officeZones, user } from "@/db/schema";
import type { GeneratedLayout } from "./generate";
import type { DeskInput, ZoneInput } from "./schemas";
import type {
  OfficeError,
  OfficePlanData,
  PlanDesk,
  PlanEmployee,
  PlanZone,
} from "./types";

export type OfficeResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: OfficeError };

const PLAN_ROW_ID = "main";

/** Определяет, какое из уникальных полей нарушено (если два админа правят одновременно). */
function mapDatabaseError(error: unknown): OfficeError {
  const text = error instanceof Error ? `${error.message} ${String(error.cause ?? "")}` : "";
  if (text.includes("desks_pc_code_unique")) return "pcTaken";
  if (text.includes("desks_code_unique")) return "codeTaken";
  process.stderr.write(`Ошибка плана офиса: ${String(error)}\n`);
  return "unknown";
}

export async function getOfficePlan(): Promise<OfficePlanData> {
  const [deskRows, zoneRows, planRows, employeeRows] = await Promise.all([
    db
      .select({
        id: desks.id,
        code: desks.code,
        pcCode: desks.pcCode,
        x: desks.x,
        y: desks.y,
        employeeId: user.id,
        employeeName: user.name,
      })
      .from(desks)
      .leftJoin(user, eq(user.deskId, desks.id))
      .orderBy(asc(desks.code)),
    db.select().from(officeZones).orderBy(asc(officeZones.createdAt), asc(officeZones.id)),
    // Саму картинку не читаем: она отдаётся отдельным запросом
    db
      .select({
        width: officePlan.width,
        height: officePlan.height,
        updatedAt: officePlan.updatedAt,
        hasImage: isNotNull(officePlan.image),
      })
      .from(officePlan)
      .where(eq(officePlan.id, PLAN_ROW_ID))
      .limit(1),
    db
      .select({ id: user.id, name: user.name, position: user.position, deskId: user.deskId })
      .from(user)
      .where(eq(user.isActive, true))
      .orderBy(asc(user.name)),
  ]);

  const plan = planRows[0];
  const image =
    plan?.hasImage && plan.width && plan.height
      ? { version: plan.updatedAt.getTime(), width: plan.width, height: plan.height }
      : null;

  const planDesks: PlanDesk[] = deskRows.map((row) => ({
    ...row,
    pcCode: row.pcCode ?? "",
  }));
  const planZones: PlanZone[] = zoneRows.map((row) => ({
    id: row.id,
    kind: row.kind,
    name: row.name,
    x: row.x,
    y: row.y,
    w: row.w,
    h: row.h,
  }));
  const employees: PlanEmployee[] = employeeRows;

  return { desks: planDesks, zones: planZones, image, employees };
}

/* ---------- Места ---------- */

async function isCodeTaken(
  column: typeof desks.code | typeof desks.pcCode,
  value: string,
  exceptId?: string,
): Promise<boolean> {
  const rows = await db.select({ id: desks.id }).from(desks).where(eq(column, value));
  return rows.some((row) => row.id !== exceptId);
}

async function checkDeskCodes(
  input: DeskInput,
  exceptId?: string,
): Promise<OfficeError | null> {
  if (await isCodeTaken(desks.code, input.code, exceptId)) return "codeTaken";
  if (await isCodeTaken(desks.pcCode, input.pcCode, exceptId)) return "pcTaken";
  return null;
}

export async function createDesk(input: DeskInput): Promise<OfficeResult<{ id: string }>> {
  const codeError = await checkDeskCodes(input);
  if (codeError) return { ok: false, error: codeError };

  const id = randomUUID();
  try {
    await db.insert(desks).values({ id, ...input });
  } catch (error: unknown) {
    return { ok: false, error: mapDatabaseError(error) };
  }
  return { ok: true, data: { id } };
}

export async function updateDesk(
  id: string,
  input: DeskInput,
): Promise<OfficeResult<{ id: string }>> {
  const existing = await db.select({ id: desks.id }).from(desks).where(eq(desks.id, id)).limit(1);
  if (existing.length === 0) return { ok: false, error: "notFound" };

  const codeError = await checkDeskCodes(input, id);
  if (codeError) return { ok: false, error: codeError };

  try {
    await db.update(desks).set(input).where(eq(desks.id, id));
  } catch (error: unknown) {
    return { ok: false, error: mapDatabaseError(error) };
  }
  return { ok: true, data: { id } };
}

/** Удаляет место; сотрудник, который за ним сидел, остаётся без места. */
export async function deleteDesk(id: string): Promise<OfficeResult<{ id: string }>> {
  const removed = await db.delete(desks).where(eq(desks.id, id)).returning({ id: desks.id });
  if (removed.length === 0) return { ok: false, error: "notFound" };
  return { ok: true, data: { id } };
}

/**
 * Привязывает сотрудника к месту (или освобождает место при userId = null).
 * Если место было занято другим, тот освобождается. Сотрудник с другого места
 * переезжает: у каждого сотрудника не больше одного места.
 */
export async function assignDesk(
  deskId: string,
  userId: string | null,
): Promise<OfficeResult<{ deskId: string }>> {
  const desk = await db.select({ id: desks.id }).from(desks).where(eq(desks.id, deskId)).limit(1);
  if (desk.length === 0) return { ok: false, error: "notFound" };

  if (userId !== null) {
    const employee = await db
      .select({ id: user.id })
      .from(user)
      .where(and(eq(user.id, userId), eq(user.isActive, true)))
      .limit(1);
    if (employee.length === 0) return { ok: false, error: "employeeInvalid" };
  }

  try {
    await db.transaction(async (tx) => {
      await tx.update(user).set({ deskId: null }).where(eq(user.deskId, deskId));
      if (userId !== null) {
        await tx.update(user).set({ deskId }).where(eq(user.id, userId));
      }
    });
  } catch (error: unknown) {
    return { ok: false, error: mapDatabaseError(error) };
  }
  return { ok: true, data: { deskId } };
}

/* ---------- Зоны ---------- */

export async function createZone(input: ZoneInput): Promise<OfficeResult<{ id: string }>> {
  const id = randomUUID();
  try {
    await db.insert(officeZones).values({ id, ...input });
  } catch (error: unknown) {
    return { ok: false, error: mapDatabaseError(error) };
  }
  return { ok: true, data: { id } };
}

export async function updateZone(
  id: string,
  input: ZoneInput,
): Promise<OfficeResult<{ id: string }>> {
  const updated = await db
    .update(officeZones)
    .set(input)
    .where(eq(officeZones.id, id))
    .returning({ id: officeZones.id });
  if (updated.length === 0) return { ok: false, error: "notFound" };
  return { ok: true, data: { id } };
}

export async function deleteZone(id: string): Promise<OfficeResult<{ id: string }>> {
  const removed = await db
    .delete(officeZones)
    .where(eq(officeZones.id, id))
    .returning({ id: officeZones.id });
  if (removed.length === 0) return { ok: false, error: "notFound" };
  return { ok: true, data: { id } };
}

/* ---------- Картинка плана ---------- */

export async function savePlanImage(image: {
  bytes: Uint8Array;
  mimeType: string;
  width: number;
  height: number;
}): Promise<void> {
  const values = {
    image: Buffer.from(image.bytes),
    mimeType: image.mimeType,
    width: image.width,
    height: image.height,
    updatedAt: new Date(),
  };
  await db
    .insert(officePlan)
    .values({ id: PLAN_ROW_ID, ...values })
    .onConflictDoUpdate({ target: officePlan.id, set: values });
}

export async function removePlanImage(): Promise<void> {
  await db
    .update(officePlan)
    .set({ image: null, mimeType: null, width: null, height: null, updatedAt: new Date() })
    .where(eq(officePlan.id, PLAN_ROW_ID));
}

export interface StoredPlanImage {
  bytes: Buffer;
  mimeType: string;
  updatedAt: Date;
}

/** Файл картинки целиком (для маршрута /api/office-plan/image). */
export async function getPlanImage(): Promise<StoredPlanImage | null> {
  const rows = await db
    .select({
      image: officePlan.image,
      mimeType: officePlan.mimeType,
      updatedAt: officePlan.updatedAt,
    })
    .from(officePlan)
    .where(eq(officePlan.id, PLAN_ROW_ID))
    .limit(1);
  const row = rows[0];
  if (!row?.image || !row.mimeType) return null;
  return { bytes: row.image, mimeType: row.mimeType, updatedAt: row.updatedAt };
}

/* ---------- Случайный план ---------- */

/**
 * Заменяет весь план сгенерированным: удаляет старые места, зоны и картинку
 * (рисунок схемы заменяет её) и снимает привязки сотрудников.
 */
export async function applyGeneratedLayout(layout: GeneratedLayout): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.update(user).set({ deskId: null }).where(isNotNull(user.deskId));
    await tx.delete(desks);
    await tx.delete(officeZones);
    await tx
      .update(officePlan)
      .set({ image: null, mimeType: null, width: null, height: null, updatedAt: new Date() })
      .where(eq(officePlan.id, PLAN_ROW_ID));

    if (layout.desks.length > 0) {
      await tx.insert(desks).values(layout.desks.map((desk) => ({ id: randomUUID(), ...desk })));
    }
    if (layout.zones.length > 0) {
      await tx.insert(officeZones).values(
        layout.zones.map((zone) => ({ id: randomUUID(), name: "", ...zone })),
      );
    }
  });
}
