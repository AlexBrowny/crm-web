import { beforeAll, describe, expect, it } from "vitest";
import { db, runMigrations } from "@/db";
import { desks } from "@/db/schema";
import { createClient } from "@/features/clients/service";
import { createEmployee, updateEmployee } from "@/features/employees/service";
import {
  advanceRequestAsEmployee,
  assignRequest,
  countRequestsByStatus,
  createRequest,
  getRequest,
  listRequests,
  updateRequest,
} from "./service";

let clientId = "";
let workerId = "";
let otherWorkerId = "";
let adminId = "";

async function mustCreateEmployee(username: string, role: "admin" | "employee"): Promise<string> {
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

async function newRequest(assigneeId: string | null = null): Promise<string> {
  const result = await createRequest({
    clientId,
    description: "Тестовая заявка",
    assigneeId,
    dueDate: null,
  });
  if (!result.ok) throw new Error(result.error);
  return result.data.id;
}

beforeAll(async () => {
  await runMigrations();
  await db.insert(desks).values({ id: "r-desk", code: "R-01", pcCode: "ПК-R1", x: 0.1, y: 0.1 });
  adminId = await mustCreateEmployee("req.admin", "admin");
  workerId = await mustCreateEmployee("req.worker", "employee");
  otherWorkerId = await mustCreateEmployee("req.other", "employee");

  const client = await createClient({
    name: "Тестовый клиент",
    phone: "+998 90 000-00-09",
    address: "Ташкент, тестовая улица, 1",
    lat: 41.3,
    lng: 69.27,
  });
  if (!client.ok) throw new Error(client.error);
  clientId = client.data.id;
});

describe("создание заявки", () => {
  it("без исполнителя заявка новая", async () => {
    const id = await newRequest();
    expect((await getRequest(id))?.status).toBe("new");
  });

  it("с исполнителем заявка сразу назначена", async () => {
    const id = await newRequest(workerId);
    const request = await getRequest(id);
    expect(request?.status).toBe("assigned");
    expect(request?.assigneeName).toBe("Тест req.worker");
  });

  it("не принимает несуществующего клиента", async () => {
    const result = await createRequest({
      clientId: "no-such-client",
      description: "Тест",
      assigneeId: null,
      dueDate: null,
    });
    expect(result).toEqual({ ok: false, error: "clientNotFound" });
  });

  it("не принимает несуществующего исполнителя", async () => {
    const result = await createRequest({
      clientId,
      description: "Тест",
      assigneeId: "no-such-user",
      dueDate: null,
    });
    expect(result).toEqual({ ok: false, error: "assigneeInvalid" });
  });
});

describe("назначение сотрудника", () => {
  it("назначение переводит новую заявку в «назначена»", async () => {
    const id = await newRequest();
    const result = await assignRequest(id, workerId);
    expect(result).toEqual({ ok: true, data: { status: "assigned" } });
    expect((await getRequest(id))?.assigneeId).toBe(workerId);
  });

  it("снятие исполнителя возвращает «новая»", async () => {
    const id = await newRequest(workerId);
    const result = await assignRequest(id, null);
    expect(result).toEqual({ ok: true, data: { status: "new" } });
  });

  it("нельзя снять исполнителя с заявки в работе", async () => {
    const id = await newRequest(workerId);
    await advanceRequestAsEmployee(id, workerId);
    const result = await assignRequest(id, null);
    expect(result).toEqual({ ok: false, error: "assigneeRequired" });
  });

  it("не назначает отключённого сотрудника", async () => {
    const disabledId = await mustCreateEmployee("req.disabled", "employee");
    await updateEmployee(
      disabledId,
      {
        name: "Тест req.disabled",
        position: "Тестер",
        department: "",
        username: "req.disabled",
        deskId: null,
        role: "employee",
        isActive: false,
        password: null,
      },
      adminId,
    );
    const id = await newRequest();
    expect(await assignRequest(id, disabledId)).toEqual({ ok: false, error: "assigneeInvalid" });
  });

  it("возвращает notFound для несуществующей заявки", async () => {
    expect(await assignRequest("nope", workerId)).toEqual({ ok: false, error: "notFound" });
  });
});

describe("работа сотрудника над заявкой", () => {
  it("двигает свою заявку: назначена → в работе → выполнена", async () => {
    const id = await newRequest(workerId);
    expect(await advanceRequestAsEmployee(id, workerId)).toEqual({ ok: true, data: { status: "in_progress" } });
    expect(await advanceRequestAsEmployee(id, workerId)).toEqual({ ok: true, data: { status: "done" } });
    expect(await advanceRequestAsEmployee(id, workerId)).toEqual({ ok: false, error: "invalidTransition" });
  });

  it("не даёт двигать чужую заявку", async () => {
    const id = await newRequest(workerId);
    expect(await advanceRequestAsEmployee(id, otherWorkerId)).toEqual({ ok: false, error: "forbidden" });
  });
});

describe("изменение заявки админом", () => {
  it("меняет описание, срок и статус", async () => {
    const id = await newRequest(workerId);
    const due = new Date("2026-12-31T18:59:59Z");
    const result = await updateRequest(id, {
      clientId,
      description: "Новое описание",
      assigneeId: workerId,
      dueDate: due,
      status: "in_progress",
    });
    expect(result.ok).toBe(true);
    const saved = await getRequest(id);
    expect(saved?.description).toBe("Новое описание");
    expect(saved?.status).toBe("in_progress");
    expect(saved?.dueAt?.toISOString()).toBe(due.toISOString());
  });

  it("не даёт поставить «выполнена» без исполнителя", async () => {
    const id = await newRequest();
    const result = await updateRequest(id, {
      clientId,
      description: "Тест",
      assigneeId: null,
      dueDate: null,
      status: "done",
    });
    expect(result).toEqual({ ok: false, error: "assigneeRequired" });
  });
});

describe("фильтр и счётчики", () => {
  it("фильтрует по статусу", async () => {
    const id = await newRequest();
    const onlyNew = await listRequests({ status: "new" });
    expect(onlyNew.every((row) => row.status === "new")).toBe(true);
    expect(onlyNew.some((row) => row.id === id)).toBe(true);
  });

  it("показывает сотруднику только его заявки", async () => {
    await newRequest(otherWorkerId);
    const mine = await listRequests({ assigneeId: workerId });
    expect(mine.length).toBeGreaterThan(0);
    expect(mine.every((row) => row.assigneeId === workerId)).toBe(true);
  });

  it("счётчики сходятся с общим числом заявок", async () => {
    const counts = await countRequestsByStatus();
    const all = await listRequests({ status: "all" });
    expect(counts.all).toBe(all.length);
    expect(counts.new + counts.assigned + counts.in_progress + counts.done).toBe(counts.all);
  });
});
