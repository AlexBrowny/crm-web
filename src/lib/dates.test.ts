import { describe, expect, it } from "vitest";
import { endOfDayInTashkent, toDateInputValue } from "./dates";

describe("даты по Ташкенту", () => {
  it("конец дня по Ташкенту это 18:59:59 UTC", () => {
    expect(endOfDayInTashkent("2026-12-20").toISOString()).toBe(
      "2026-12-20T18:59:59.000Z",
    );
  });

  it("туда и обратно даёт ту же дату", () => {
    expect(toDateInputValue(endOfDayInTashkent("2026-12-20"))).toBe("2026-12-20");
  });

  it("пустая дата превращается в пустую строку", () => {
    expect(toDateInputValue(null)).toBe("");
  });
});
