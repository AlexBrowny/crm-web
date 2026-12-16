import { describe, expect, it } from "vitest";
import { isPastLateThreshold, lateMinutes } from "./lateness";

/** Время по Ташкенту (UTC+5) → Date. 2026-12-16 — среда. */
const at = (time: string, date = "2026-12-16") => new Date(`${date}T${time}+05:00`);

describe("lateMinutes (таблица из SPEC)", () => {
  it.each([
    ["08:50:00", 0],
    ["09:00:00", 0],
    ["09:04:00", 0],
    ["09:05:00", 0],
    ["09:05:01", 5],
    ["09:20:00", 20],
    ["10:00:00", 60],
  ])("приход в %s: опоздание %i мин", (time, expected) => {
    expect(lateMinutes(at(time))).toBe(expected);
  });

  it("в выходной опоздания нет (суббота 2026-12-19)", () => {
    expect(lateMinutes(at("10:30:00", "2026-12-19"))).toBe(0);
  });

  it("считает по Ташкенту, а не по UTC: 04:10 UTC это 09:10 в Ташкенте", () => {
    expect(lateMinutes(new Date("2026-12-16T04:10:00Z"))).toBe(10);
  });
});

describe("isPastLateThreshold", () => {
  it("до 09:05:00 включительно ещё рано", () => {
    expect(isPastLateThreshold(at("09:05:00"))).toBe(false);
    expect(isPastLateThreshold(at("08:00:00"))).toBe(false);
  });

  it("после 09:05:00 в рабочий день уже пора", () => {
    expect(isPastLateThreshold(at("09:05:01"))).toBe(true);
    expect(isPastLateThreshold(at("18:00:00"))).toBe(true);
  });

  it("в выходной не наступает", () => {
    expect(isPastLateThreshold(at("12:00:00", "2026-12-20"))).toBe(false);
  });
});
