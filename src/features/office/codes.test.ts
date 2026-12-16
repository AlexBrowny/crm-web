import { describe, expect, it } from "vitest";
import { nextDeskCodes } from "./codes";

describe("nextDeskCodes", () => {
  it("для пустого плана начинает с М-01 и ПК-01", () => {
    expect(nextDeskCodes([])).toEqual({ code: "М-01", pcCode: "ПК-01" });
  });

  it("берёт максимальный номер и прибавляет единицу", () => {
    expect(
      nextDeskCodes([
        { code: "М-01", pcCode: "ПК-01" },
        { code: "М-07", pcCode: "ПК-03" },
      ]),
    ).toEqual({ code: "М-08", pcCode: "ПК-04" });
  });

  it("справляется с пустым номером компьютера и чужими кодами", () => {
    expect(nextDeskCodes([{ code: "A-12", pcCode: null }])).toEqual({
      code: "М-13",
      pcCode: "ПК-01",
    });
  });
});
