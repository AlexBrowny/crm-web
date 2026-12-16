export const ZONE_KINDS = [
  "reception",
  "kitchen",
  "meeting_room",
  "restroom",
  "open_space",
  "lounge",
  "server_room",
  "storage",
  "phone_booth",
] as const;

export type ZoneKind = (typeof ZONE_KINDS)[number];

/** Цвет зоны на плане (заливка берётся из него с прозрачностью). */
export const ZONE_COLORS: Readonly<Record<ZoneKind, string>> = {
  reception: "#6366f1",
  kitchen: "#f59e0b",
  meeting_room: "#0ea5e9",
  restroom: "#14b8a6",
  open_space: "#94a3b8",
  lounge: "#ec4899",
  server_room: "#475569",
  storage: "#a16207",
  phone_booth: "#8b5cf6",
};

export function isZoneKind(value: unknown): value is ZoneKind {
  return (
    typeof value === "string" && (ZONE_KINDS as readonly string[]).includes(value)
  );
}

/** Префиксы номеров: место М-01, компьютер ПК-01. */
export const DESK_CODE_PREFIX = "М";
export const PC_CODE_PREFIX = "ПК";

/** Минимальная сторона зоны в долях картинки (2%): меньше зону не нарисовать. */
export const MIN_ZONE_SIDE = 0.02;

/** Размер плана по умолчанию, пока картинки нет. */
export const DEFAULT_PLAN_SIZE = { width: 1600, height: 1000 } as const;
