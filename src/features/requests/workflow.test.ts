import { describe, expect, it } from "vitest";
import {
  isOverdue,
  isRequestStatus,
  nextStatusForEmployee,
  resolveStatus,
} from "./workflow";

describe("resolveStatus", () => {
  it("новая заявка без исполнителя остаётся новой", () => {
    expect(resolveStatus(undefined, null)).toEqual({ ok: true, status: "new" });
    expect(resolveStatus("new", null)).toEqual({ ok: true, status: "new" });
  });

  it("при назначении исполнителя новая становится назначенной", () => {
    expect(resolveStatus(undefined, "u1")).toEqual({ ok: true, status: "assigned" });
    expect(resolveStatus("new", "u1")).toEqual({ ok: true, status: "assigned" });
  });

  it("если убрать исполнителя у назначенной, она снова новая", () => {
    expect(resolveStatus("assigned", null)).toEqual({ ok: true, status: "new" });
  });

  it("«в работе» и «выполнена» без исполнителя невозможны", () => {
    expect(resolveStatus("in_progress", null)).toEqual({ ok: false, error: "assigneeRequired" });
    expect(resolveStatus("done", null)).toEqual({ ok: false, error: "assigneeRequired" });
  });

  it("с исполнителем сохраняет выбранный статус", () => {
    expect(resolveStatus("in_progress", "u1")).toEqual({ ok: true, status: "in_progress" });
    expect(resolveStatus("done", "u1")).toEqual({ ok: true, status: "done" });
  });
});

describe("nextStatusForEmployee", () => {
  it("двигает только вперёд", () => {
    expect(nextStatusForEmployee("assigned")).toBe("in_progress");
    expect(nextStatusForEmployee("in_progress")).toBe("done");
  });

  it("не даёт двигать новую и выполненную", () => {
    expect(nextStatusForEmployee("new")).toBeNull();
    expect(nextStatusForEmployee("done")).toBeNull();
  });
});

describe("isOverdue", () => {
  const now = new Date("2026-12-16T10:00:00Z");
  const past = new Date("2026-12-15T10:00:00Z");
  const future = new Date("2026-12-20T10:00:00Z");

  it("просрочена, если срок прошёл и заявка не выполнена", () => {
    expect(isOverdue(past, "in_progress", now)).toBe(true);
  });

  it("не просрочена: срок впереди, срока нет или заявка выполнена", () => {
    expect(isOverdue(future, "assigned", now)).toBe(false);
    expect(isOverdue(null, "new", now)).toBe(false);
    expect(isOverdue(past, "done", now)).toBe(false);
  });
});

describe("isRequestStatus", () => {
  it("узнаёт только настоящие статусы", () => {
    expect(isRequestStatus("done")).toBe(true);
    expect(isRequestStatus("cancelled")).toBe(false);
    expect(isRequestStatus(42)).toBe(false);
  });
});
