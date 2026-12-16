import { describe, expect, it } from "vitest";
import { deskInputSchema, zoneInputSchema } from "./schemas";

describe("deskInputSchema", () => {
  const valid = { code: "М-01", pcCode: "ПК-01", x: 0.5, y: 0.25 };

  it("принимает место с долями внутри картинки", () => {
    expect(deskInputSchema.safeParse(valid).success).toBe(true);
  });

  it("отклоняет координаты вне 0..1", () => {
    expect(deskInputSchema.safeParse({ ...valid, x: 1.2 }).success).toBe(false);
    expect(deskInputSchema.safeParse({ ...valid, y: -0.1 }).success).toBe(false);
  });

  it("отклоняет пустой номер места или компьютера", () => {
    expect(deskInputSchema.safeParse({ ...valid, code: "  " }).success).toBe(false);
    expect(deskInputSchema.safeParse({ ...valid, pcCode: "" }).success).toBe(false);
  });
});

describe("zoneInputSchema", () => {
  const valid = { kind: "kitchen", name: "", x: 0.1, y: 0.1, w: 0.2, h: 0.2 };

  it("принимает нормальную зону", () => {
    expect(zoneInputSchema.safeParse(valid).success).toBe(true);
  });

  it("отклоняет зону, вылезающую за край картинки", () => {
    expect(zoneInputSchema.safeParse({ ...valid, x: 0.9, w: 0.2 }).success).toBe(false);
    expect(zoneInputSchema.safeParse({ ...valid, y: 0.95, h: 0.1 }).success).toBe(false);
  });

  it("отклоняет слишком маленькую зону", () => {
    expect(zoneInputSchema.safeParse({ ...valid, w: 0.005 }).success).toBe(false);
  });

  it("отклоняет неизвестный вид зоны", () => {
    expect(zoneInputSchema.safeParse({ ...valid, kind: "garage" }).success).toBe(false);
  });
});
