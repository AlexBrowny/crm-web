import { randomUUID } from "node:crypto";
import { and, asc, desc, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/db";
import { attendanceEvents, desks, user, workdays } from "@/db/schema";
import { tashkentParts } from "@/lib/dates";
import { isPastLateThreshold, lateMinutes } from "./lateness";

export interface Workday {
  id: string;
  date: string;
  checkInAt: Date;
  checkOutAt: Date | null;
  lateMinutes: number;
}

export type AttendanceError =
  | "alreadyCheckedIn"
  | "notCheckedIn"
  | "alreadyEnded"
  | "unknown";

export type AttendanceResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: AttendanceError };

const workdayColumns = {
  id: workdays.id,
  date: workdays.date,
  checkInAt: workdays.checkInAt,
  checkOutAt: workdays.checkOutAt,
  lateMinutes: workdays.lateMinutes,
};

/** Рабочий день сотрудника на сегодня (по Ташкенту) или null, если он ещё не пришёл. */
export async function getTodayWorkday(
  userId: string,
  now: Date = new Date(),
): Promise<Workday | null> {
  const { date } = tashkentParts(now);
  const rows = await db
    .select(workdayColumns)
    .from(workdays)
    .where(and(eq(workdays.userId, userId), eq(workdays.date, date)))
    .limit(1);
  return rows[0] ?? null;
}

/**
 * Отметка прихода. Время берётся с сервера (по часам клиента верить нельзя).
 * Приход после 09:05:00 в рабочий день записывается как опоздание.
 * Второй раз за день отметиться нельзя, в том числе после «Закончить работу».
 */
export async function checkIn(
  userId: string,
  now: Date = new Date(),
): Promise<AttendanceResult<Workday>> {
  const { date } = tashkentParts(now);
  const late = lateMinutes(now);

  try {
    const created = await db.transaction(async (tx) => {
      const inserted = await tx
        .insert(workdays)
        .values({ id: randomUUID(), userId, date, checkInAt: now, lateMinutes: late })
        .onConflictDoNothing()
        .returning(workdayColumns);
      if (inserted.length === 0) return null;

      await tx.insert(attendanceEvents).values({
        id: randomUUID(),
        userId,
        type: "check_in",
        at: now,
      });
      return inserted[0];
    });

    if (!created) return { ok: false, error: "alreadyCheckedIn" };
    return { ok: true, data: created };
  } catch (error: unknown) {
    process.stderr.write(`Не удалось отметить приход: ${String(error)}\n`);
    return { ok: false, error: "unknown" };
  }
}

/** Кнопка «Закончить работу»: запоминает время ухода и завершает рабочий день. */
export async function checkOut(
  userId: string,
  now: Date = new Date(),
): Promise<AttendanceResult<Workday>> {
  const today = await getTodayWorkday(userId, now);
  if (!today) return { ok: false, error: "notCheckedIn" };
  if (today.checkOutAt) return { ok: false, error: "alreadyEnded" };

  try {
    const updated = await db.transaction(async (tx) => {
      const rows = await tx
        .update(workdays)
        .set({ checkOutAt: now })
        // isNull защищает от двойного нажатия: второй запрос ничего не изменит
        .where(and(eq(workdays.id, today.id), isNull(workdays.checkOutAt)))
        .returning(workdayColumns);
      if (rows.length === 0) return null;

      await tx.insert(attendanceEvents).values({
        id: randomUUID(),
        userId,
        type: "leave",
        reason: "end_of_day",
        at: now,
      });
      return rows[0];
    });

    if (!updated) return { ok: false, error: "alreadyEnded" };
    return { ok: true, data: updated };
  } catch (error: unknown) {
    process.stderr.write(`Не удалось отметить уход: ${String(error)}\n`);
    return { ok: false, error: "unknown" };
  }
}

export interface UserDesk {
  code: string;
  pcCode: string | null;
}

/** Рабочее место сотрудника (для экрана отметки прихода) или null, если не назначено. */
export async function getUserDesk(userId: string): Promise<UserDesk | null> {
  const rows = await db
    .select({ code: desks.code, pcCode: desks.pcCode })
    .from(user)
    .innerJoin(desks, eq(user.deskId, desks.id))
    .where(eq(user.id, userId))
    .limit(1);
  return rows[0] ?? null;
}

export interface MissingEmployee {
  id: string;
  name: string;
  position: string;
  deskCode: string | null;
}

export interface LateEmployee {
  id: string;
  name: string;
  checkInAt: Date;
  lateMinutes: number;
}

export interface TodaySummary {
  /** Уже позже 09:05 в рабочий день: неотметившиеся считаются опоздавшими */
  pastThreshold: boolean;
  /** Сколько сотрудников должны отметиться */
  expected: number;
  checkedIn: number;
  /** Не отметились сегодня (показывать, когда pastThreshold = true) */
  missing: MissingEmployee[];
  /** Пришли сегодня с опозданием, самые поздние первыми */
  late: LateEmployee[];
}

/** Сводка дня для админа. Считаются работающие сотрудники с ролью «сотрудник». */
export async function getTodaySummary(now: Date = new Date()): Promise<TodaySummary> {
  const { date } = tashkentParts(now);

  const [employees, arrivals] = await Promise.all([
    db
      .select({
        id: user.id,
        name: user.name,
        position: user.position,
        deskCode: desks.code,
      })
      .from(user)
      .leftJoin(desks, eq(user.deskId, desks.id))
      .where(and(eq(user.isActive, true), eq(user.role, "employee")))
      .orderBy(asc(user.name)),
    db
      .select({
        userId: workdays.userId,
        checkInAt: workdays.checkInAt,
        lateMinutes: workdays.lateMinutes,
      })
      .from(workdays)
      .where(eq(workdays.date, date)),
  ]);

  const arrivedIds = new Set(arrivals.map((arrival) => arrival.userId));
  const employeeIds = new Set(employees.map((employee) => employee.id));

  const lateRows = await db
    .select({
      id: user.id,
      name: user.name,
      checkInAt: workdays.checkInAt,
      lateMinutes: workdays.lateMinutes,
    })
    .from(workdays)
    .innerJoin(user, eq(workdays.userId, user.id))
    .where(and(eq(workdays.date, date), gt(workdays.lateMinutes, 0)))
    .orderBy(desc(workdays.lateMinutes));

  return {
    pastThreshold: isPastLateThreshold(now),
    expected: employees.length,
    checkedIn: arrivals.filter((arrival) => employeeIds.has(arrival.userId)).length,
    missing: employees.filter((employee) => !arrivedIds.has(employee.id)),
    late: lateRows.filter((row) => employeeIds.has(row.id)),
  };
}
