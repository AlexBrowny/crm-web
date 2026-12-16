import { DESK_CODE_PREFIX, PC_CODE_PREFIX } from "./zones";

/** Число в конце кода: «М-07» → 7. Если числа нет, 0. */
function trailingNumber(code: string): number {
  const match = /(\d+)\s*$/.exec(code);
  return match ? Number(match[1]) : 0;
}

function format(prefix: string, value: number): string {
  return `${prefix}-${String(value).padStart(2, "0")}`;
}

/**
 * Следующие свободные номера для нового места: берём максимальный номер
 * среди существующих и прибавляем единицу (М-04 и ПК-04, если последний М-03).
 */
export function nextDeskCodes(
  existing: ReadonlyArray<{ code: string; pcCode: string | null }>,
): { code: string; pcCode: string } {
  const lastDesk = Math.max(0, ...existing.map((desk) => trailingNumber(desk.code)));
  const lastPc = Math.max(0, ...existing.map((desk) => trailingNumber(desk.pcCode ?? "")));
  return {
    code: format(DESK_CODE_PREFIX, lastDesk + 1),
    pcCode: format(PC_CODE_PREFIX, lastPc + 1),
  };
}

export function deskCode(index: number): string {
  return format(DESK_CODE_PREFIX, index);
}

export function pcCode(index: number): string {
  return format(PC_CODE_PREFIX, index);
}
