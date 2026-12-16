import { deskCode, pcCode } from "./codes";
import type { ZoneKind } from "./zones";

export interface GeneratedZone {
  kind: ZoneKind;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface GeneratedDesk {
  code: string;
  pcCode: string;
  x: number;
  y: number;
}

export interface GeneratedLayout {
  zones: GeneratedZone[];
  desks: GeneratedDesk[];
}

export const GENERATED_DESK_COUNT = 11;

/** Небольшой детерминированный генератор случайных чисел (одно зерно = один план). */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Перемешивание Фишера: Йетса, без изменения исходного массива. */
function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

const MARGIN = 0.03;
const GAP = 0.012;

/** Комнаты в ряд: ширины случайные, но вместе занимают всю полосу. */
function buildRoomRow(
  kinds: readonly ZoneKind[],
  y: number,
  h: number,
  random: () => number,
): GeneratedZone[] {
  const weights = kinds.map(() => 1 + random());
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
  const free = 1 - 2 * MARGIN - GAP * (kinds.length - 1);

  let cursor = MARGIN;
  return kinds.map((kind, index) => {
    const w = (weights[index] / totalWeight) * free;
    const zone = { kind, x: cursor, y, w, h };
    cursor += w + GAP;
    return zone;
  });
}

const EXTRA_KINDS: readonly ZoneKind[] = ["lounge", "server_room", "storage", "phone_booth"];

/** Варианты рядов для 11 мест: сколько мест в каждом ряду. */
const ROW_SHAPES: ReadonlyArray<readonly number[]> = [
  [6, 5],
  [5, 6],
  [4, 4, 3],
  [3, 4, 4],
];

/**
 * Случайный, но аккуратный план офиса: сверху ресепшн, кухня, переговорная,
 * внизу уборная и ещё 1–2 случайные комнаты, посередине опенспейс с 11 местами.
 * Все числа — доли картинки (0..1).
 */
export function generateOfficeLayout(seed: number): GeneratedLayout {
  const random = mulberry32(seed);

  const topExtra = random() < 0.5 ? 1 : 0;
  const extras = shuffle(EXTRA_KINDS, random);
  const topKinds = shuffle<ZoneKind>(
    ["reception", "kitchen", "meeting_room", ...extras.slice(0, topExtra)],
    random,
  );
  const bottomKinds = shuffle<ZoneKind>(
    ["restroom", ...extras.slice(topExtra, topExtra + 1 + Math.floor(random() * 2))],
    random,
  );

  const openSpace: GeneratedZone = {
    kind: "open_space",
    x: MARGIN,
    y: 0.34,
    w: 1 - 2 * MARGIN,
    h: 0.34,
  };

  const zones: GeneratedZone[] = [
    ...buildRoomRow(topKinds, MARGIN, 0.27, random),
    openSpace,
    ...buildRoomRow(bottomKinds, 0.72, 0.25, random),
  ];

  const shape = ROW_SHAPES[Math.floor(random() * ROW_SHAPES.length)];
  const rowTop = openSpace.y + 0.07;
  const rowBottom = openSpace.y + openSpace.h - 0.07;
  const left = openSpace.x + 0.05;
  const right = openSpace.x + openSpace.w - 0.05;

  const desks: GeneratedDesk[] = [];
  shape.forEach((count, rowIndex) => {
    const y = shape.length === 1 ? (rowTop + rowBottom) / 2 : rowTop + ((rowBottom - rowTop) * rowIndex) / (shape.length - 1);
    for (let i = 0; i < count; i += 1) {
      const jitter = (random() - 0.5) * 0.012;
      const x = left + ((right - left) * (i + 0.5)) / count + jitter;
      const number = desks.length + 1;
      desks.push({ code: deskCode(number), pcCode: pcCode(number), x, y });
    }
  });

  return { zones, desks };
}
