import { beforeAll, describe, expect, it } from "vitest";
import { runMigrations } from "@/db";
import { createEmployee, getEmployee } from "@/features/employees/service";
import { generateOfficeLayout } from "./generate";
import {
  applyGeneratedLayout,
  assignDesk,
  createDesk,
  createZone,
  deleteDesk,
  deleteZone,
  getOfficePlan,
  getPlanImage,
  removePlanImage,
  savePlanImage,
  updateDesk,
  updateZone,
} from "./service";

async function employee(username: string): Promise<string> {
  const result = await createEmployee({
    name: `Тест ${username}`,
    position: "Тестер",
    department: "",
    username,
    deskId: null,
    role: "employee",
    password: "test-password-123",
  });
  if (!result.ok) throw new Error(result.error);
  return result.data.id;
}

async function desk(code: string, pc: string, x = 0.5, y = 0.5): Promise<string> {
  const result = await createDesk({ code, pcCode: pc, x, y });
  if (!result.ok) throw new Error(result.error);
  return result.data.id;
}

beforeAll(async () => {
  await runMigrations();
});

describe("рабочие места", () => {
  it("создаёт место и хранит координаты в долях как есть", async () => {
    const id = await desk("М-01", "ПК-01", 0.123456, 0.654321);
    const plan = await getOfficePlan();
    const saved = plan.desks.find((item) => item.id === id);
    expect(saved).toMatchObject({ code: "М-01", pcCode: "ПК-01", x: 0.123456, y: 0.654321 });
  });

  it("не даёт повторить номер места или номер компьютера", async () => {
    await desk("М-02", "ПК-02");
    expect(await createDesk({ code: "М-02", pcCode: "ПК-99", x: 0.1, y: 0.1 })).toEqual({
      ok: false,
      error: "codeTaken",
    });
    expect(await createDesk({ code: "М-99", pcCode: "ПК-02", x: 0.1, y: 0.1 })).toEqual({
      ok: false,
      error: "pcTaken",
    });
  });

  it("двигает место и меняет номера", async () => {
    const id = await desk("М-03", "ПК-03");
    const result = await updateDesk(id, { code: "М-33", pcCode: "ПК-33", x: 0.9, y: 0.1 });
    expect(result.ok).toBe(true);
    const saved = (await getOfficePlan()).desks.find((item) => item.id === id);
    expect(saved).toMatchObject({ code: "М-33", pcCode: "ПК-33", x: 0.9, y: 0.1 });
  });

  it("позволяет сохранить место с его же номерами", async () => {
    const id = await desk("М-04", "ПК-04");
    const result = await updateDesk(id, { code: "М-04", pcCode: "ПК-04", x: 0.4, y: 0.4 });
    expect(result.ok).toBe(true);
  });

  it("возвращает notFound для чужого id", async () => {
    expect(await updateDesk("нет-такого", { code: "М-77", pcCode: "ПК-77", x: 0, y: 0 })).toEqual({
      ok: false,
      error: "notFound",
    });
    expect(await deleteDesk("нет-такого")).toEqual({ ok: false, error: "notFound" });
  });
});

describe("привязка сотрудника к месту", () => {
  it("привязывает сотрудника и показывает его на месте", async () => {
    const deskId = await desk("М-10", "ПК-10");
    const userId = await employee("plan.one");
    expect((await assignDesk(deskId, userId)).ok).toBe(true);

    const saved = (await getOfficePlan()).desks.find((item) => item.id === deskId);
    expect(saved?.employeeId).toBe(userId);
    expect(saved?.employeeName).toBe("Тест plan.one");
  });

  it("новый сотрудник на занятом месте освобождает прежнего", async () => {
    const deskId = await desk("М-11", "ПК-11");
    const first = await employee("plan.first");
    const second = await employee("plan.second");
    await assignDesk(deskId, first);
    await assignDesk(deskId, second);

    expect((await getEmployee(first))?.deskId).toBeNull();
    expect((await getEmployee(second))?.deskId).toBe(deskId);
  });

  it("сотрудник переезжает: старое место освобождается", async () => {
    const oldDesk = await desk("М-12", "ПК-12");
    const newDesk = await desk("М-13", "ПК-13");
    const userId = await employee("plan.mover");
    await assignDesk(oldDesk, userId);
    await assignDesk(newDesk, userId);

    const plan = await getOfficePlan();
    expect(plan.desks.find((item) => item.id === oldDesk)?.employeeId).toBeNull();
    expect(plan.desks.find((item) => item.id === newDesk)?.employeeId).toBe(userId);
  });

  it("освобождает место, если передать null", async () => {
    const deskId = await desk("М-14", "ПК-14");
    const userId = await employee("plan.leaver");
    await assignDesk(deskId, userId);
    await assignDesk(deskId, null);
    expect((await getEmployee(userId))?.deskId).toBeNull();
  });

  it("не привязывает несуществующего сотрудника или к несуществующему месту", async () => {
    const deskId = await desk("М-15", "ПК-15");
    expect(await assignDesk(deskId, "нет-такого")).toEqual({ ok: false, error: "employeeInvalid" });
    expect(await assignDesk("нет-такого", null)).toEqual({ ok: false, error: "notFound" });
  });

  it("при удалении места сотрудник остаётся без места", async () => {
    const deskId = await desk("М-16", "ПК-16");
    const userId = await employee("plan.orphan");
    await assignDesk(deskId, userId);
    expect((await deleteDesk(deskId)).ok).toBe(true);
    expect((await getEmployee(userId))?.deskId).toBeNull();
  });
});

describe("зоны", () => {
  it("создаёт, двигает и удаляет зону", async () => {
    const created = await createZone({ kind: "kitchen", name: "Кухня", x: 0.1, y: 0.1, w: 0.2, h: 0.2 });
    if (!created.ok) throw new Error(created.error);
    const { id } = created.data;

    expect((await updateZone(id, { kind: "kitchen", name: "Кухня", x: 0.5, y: 0.5, w: 0.3, h: 0.3 })).ok).toBe(true);
    const saved = (await getOfficePlan()).zones.find((zone) => zone.id === id);
    expect(saved).toMatchObject({ kind: "kitchen", x: 0.5, y: 0.5, w: 0.3, h: 0.3 });

    expect((await deleteZone(id)).ok).toBe(true);
    expect((await getOfficePlan()).zones.some((zone) => zone.id === id)).toBe(false);
  });

  it("возвращает notFound для чужого id", async () => {
    expect(await deleteZone("нет-такого")).toEqual({ ok: false, error: "notFound" });
  });
});

describe("картинка плана", () => {
  it("сохраняет, отдаёт и удаляет картинку", async () => {
    const bytes = new Uint8Array([1, 2, 3, 4, 5]);
    await savePlanImage({ bytes, mimeType: "image/png", width: 800, height: 600 });

    const plan = await getOfficePlan();
    expect(plan.image).toMatchObject({ width: 800, height: 600 });

    const stored = await getPlanImage();
    expect(stored?.mimeType).toBe("image/png");
    expect([...(stored?.bytes ?? [])]).toEqual([1, 2, 3, 4, 5]);

    await removePlanImage();
    expect((await getOfficePlan()).image).toBeNull();
    expect(await getPlanImage()).toBeNull();
  });
});

describe("случайный план", () => {
  it("заменяет места и зоны на 11 новых и снимает привязки", async () => {
    const deskId = await desk("М-90", "ПК-90");
    const userId = await employee("plan.random");
    await assignDesk(deskId, userId);
    await savePlanImage({ bytes: new Uint8Array([9]), mimeType: "image/png", width: 500, height: 500 });

    await applyGeneratedLayout(generateOfficeLayout(7));

    const plan = await getOfficePlan();
    expect(plan.desks).toHaveLength(11);
    expect(plan.zones.length).toBeGreaterThanOrEqual(6);
    expect(plan.desks.every((item) => item.employeeId === null)).toBe(true);
    expect(plan.image).toBeNull();
    expect((await getEmployee(userId))?.deskId).toBeNull();
    expect(plan.employees.some((item) => item.id === userId)).toBe(true);
  });

  it("повторное применение не плодит места", async () => {
    await applyGeneratedLayout(generateOfficeLayout(1));
    await applyGeneratedLayout(generateOfficeLayout(2));
    expect((await getOfficePlan()).desks).toHaveLength(11);
  });
});
