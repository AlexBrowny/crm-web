import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import { db, runMigrations } from "@/db";
import { attendanceEvents } from "@/db/schema";
import { createEmployee } from "@/features/employees/service";
import { checkIn, checkOut, getTodayWorkday, getTodaySummary } from "./service";

/** Время по Ташкенту. 2026-12-16 — среда, 2026-12-17 — четверг. */
const at = (time: string, date = "2026-12-16") => new Date(`${date}T${time}+05:00`);

async function employee(username: string, role: "admin" | "employee" = "employee"): Promise<string> {
  const result = await createEmployee({
    name: `Тест ${username}`,
    position: "Тестер",
    department: "",
    username,
    deskId: null,
    role,
    password: "test-password-123",
  });
  if (!result.ok) throw new Error(result.error);
  return result.data.id;
}

beforeAll(async () => {
  await runMigrations();
});

describe("отметка прихода", () => {
  it("запоминает время прихода и считает вовремя до 09:05:00", async () => {
    const id = await employee("att.ontime");
    const result = await checkIn(id, at("09:05:00"));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.checkInAt.toISOString()).toBe(at("09:05:00").toISOString());
    expect(result.data.lateMinutes).toBe(0);
  });

  it("после 09:05 записывает опоздание в минутах", async () => {
    const id = await employee("att.late");
    const result = await checkIn(id, at("09:12:30"));
    expect(result.ok && result.data.lateMinutes).toBe(12);
  });

  it("второй раз за день отметиться нельзя", async () => {
    const id = await employee("att.twice");
    await checkIn(id, at("09:00:00"));
    expect(await checkIn(id, at("09:30:00"))).toEqual({ ok: false, error: "alreadyCheckedIn" });
    // время первого прихода не перезаписалось
    expect((await getTodayWorkday(id, at("12:00:00")))?.checkInAt.toISOString()).toBe(
      at("09:00:00").toISOString(),
    );
  });

  it("на следующий день отметиться можно снова", async () => {
    const id = await employee("att.nextday");
    await checkIn(id, at("09:00:00"));
    const next = await checkIn(id, at("08:55:00", "2026-12-17"));
    expect(next.ok).toBe(true);
  });

  it("ночью после полуночи по Ташкенту это уже новый день", async () => {
    const id = await employee("att.midnight");
    await checkIn(id, at("23:50:00"));
    expect((await getTodayWorkday(id, at("00:10:00", "2026-12-17")))).toBeNull();
  });

  it("пишет событие в журнал", async () => {
    const id = await employee("att.journal");
    await checkIn(id, at("09:00:00"));
    const events = await db.select().from(attendanceEvents).where(eq(attendanceEvents.userId, id));
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ type: "check_in", manual: false });
  });
});

describe("«Закончить работу»", () => {
  it("запоминает время ухода и пишет событие «конец дня»", async () => {
    const id = await employee("att.out");
    await checkIn(id, at("09:00:00"));
    const result = await checkOut(id, at("18:07:00"));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.checkOutAt?.toISOString()).toBe(at("18:07:00").toISOString());

    const events = await db.select().from(attendanceEvents).where(eq(attendanceEvents.userId, id));
    expect(events.map((event) => `${event.type}:${event.reason}`).sort()).toEqual([
      "check_in:null",
      "leave:end_of_day",
    ]);
  });

  it("нельзя уйти, не придя", async () => {
    const id = await employee("att.noin");
    expect(await checkOut(id, at("18:00:00"))).toEqual({ ok: false, error: "notCheckedIn" });
  });

  it("нельзя закончить работу дважды", async () => {
    const id = await employee("att.outtwice");
    await checkIn(id, at("09:00:00"));
    await checkOut(id, at("18:00:00"));
    expect(await checkOut(id, at("18:30:00"))).toEqual({ ok: false, error: "alreadyEnded" });
  });

  it("после ухода в тот же день прийти снова нельзя", async () => {
    const id = await employee("att.back");
    await checkIn(id, at("09:00:00"));
    await checkOut(id, at("13:00:00"));
    expect(await checkIn(id, at("14:00:00"))).toEqual({ ok: false, error: "alreadyCheckedIn" });
  });
});

describe("сводка для админа", () => {
  // Отдельный день, чтобы не пересекаться с остальными тестами
  const day = "2026-12-18"; // пятница

  it("до 09:05 неотметившиеся ещё не опоздавшие", async () => {
    const summary = await getTodaySummary(at("09:05:00", day));
    expect(summary.pastThreshold).toBe(false);
  });

  it("после 09:05 показывает, кто не отметился, и кто опоздал", async () => {
    const onTime = await employee("sum.ontime");
    const late = await employee("sum.late");
    const absent = await employee("sum.absent");
    const boss = await employee("sum.admin", "admin");
    await checkIn(onTime, at("08:58:00", day));
    await checkIn(late, at("09:25:00", day));

    const summary = await getTodaySummary(at("10:00:00", day));
    expect(summary.pastThreshold).toBe(true);

    const missingIds = summary.missing.map((item) => item.id);
    expect(missingIds).toContain(absent);
    expect(missingIds).not.toContain(onTime);
    expect(missingIds).not.toContain(late);
    // админ не обязан отмечаться
    expect(missingIds).not.toContain(boss);

    expect(summary.late.find((item) => item.id === late)?.lateMinutes).toBe(25);
    expect(summary.late.some((item) => item.id === onTime)).toBe(false);
    expect(summary.checkedIn + summary.missing.length).toBe(summary.expected);
  });

  it("в выходной порог не наступает", async () => {
    const summary = await getTodaySummary(at("12:00:00", "2026-12-20"));
    expect(summary.pastThreshold).toBe(false);
  });
});
