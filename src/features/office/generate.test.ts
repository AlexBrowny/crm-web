import { describe, expect, it } from "vitest";
import { generateOfficeLayout, GENERATED_DESK_COUNT } from "./generate";

const SEEDS = [1, 7, 42, 2026, 123456, 987654321];

function intersects(
  a: { x: number; y: number; w: number; h: number },
  b: { x: number; y: number; w: number; h: number },
): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

describe("generateOfficeLayout", () => {
  it.each(SEEDS)("зерно %i: ровно 11 мест с уникальными номерами", (seed) => {
    const { desks } = generateOfficeLayout(seed);
    expect(desks).toHaveLength(GENERATED_DESK_COUNT);
    expect(new Set(desks.map((desk) => desk.code)).size).toBe(GENERATED_DESK_COUNT);
    expect(new Set(desks.map((desk) => desk.pcCode)).size).toBe(GENERATED_DESK_COUNT);
    expect(desks[0].code).toBe("М-01");
    expect(desks[0].pcCode).toBe("ПК-01");
  });

  it.each(SEEDS)("зерно %i: всё лежит внутри картинки (0..1)", (seed) => {
    const { desks, zones } = generateOfficeLayout(seed);
    for (const desk of desks) {
      expect(desk.x).toBeGreaterThanOrEqual(0);
      expect(desk.x).toBeLessThanOrEqual(1);
      expect(desk.y).toBeGreaterThanOrEqual(0);
      expect(desk.y).toBeLessThanOrEqual(1);
    }
    for (const zone of zones) {
      expect(zone.x).toBeGreaterThanOrEqual(0);
      expect(zone.y).toBeGreaterThanOrEqual(0);
      expect(zone.x + zone.w).toBeLessThanOrEqual(1 + 1e-9);
      expect(zone.y + zone.h).toBeLessThanOrEqual(1 + 1e-9);
    }
  });

  it.each(SEEDS)("зерно %i: есть обязательные зоны и несколько комнат", (seed) => {
    const kinds = generateOfficeLayout(seed).zones.map((zone) => zone.kind);
    for (const required of ["reception", "kitchen", "meeting_room", "restroom", "open_space"]) {
      expect(kinds).toContain(required);
    }
    expect(kinds.length).toBeGreaterThanOrEqual(6);
  });

  it.each(SEEDS)("зерно %i: зоны не пересекаются", (seed) => {
    const { zones } = generateOfficeLayout(seed);
    for (let i = 0; i < zones.length; i += 1) {
      for (let j = i + 1; j < zones.length; j += 1) {
        expect(intersects(zones[i], zones[j])).toBe(false);
      }
    }
  });

  it.each(SEEDS)("зерно %i: места стоят только в опенспейсе", (seed) => {
    const { desks, zones } = generateOfficeLayout(seed);
    const open = zones.find((zone) => zone.kind === "open_space");
    expect(open).toBeDefined();
    for (const desk of desks) {
      const containing = zones.filter(
        (zone) =>
          desk.x >= zone.x && desk.x <= zone.x + zone.w && desk.y >= zone.y && desk.y <= zone.y + zone.h,
      );
      expect(containing.map((zone) => zone.kind)).toEqual(["open_space"]);
    }
  });

  it("одно зерно даёт один и тот же план", () => {
    expect(generateOfficeLayout(42)).toEqual(generateOfficeLayout(42));
  });

  it("разные зёрна дают разные планы", () => {
    expect(generateOfficeLayout(1)).not.toEqual(generateOfficeLayout(2));
  });
});
