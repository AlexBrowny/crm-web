import {
  LATE_THRESHOLD_SECONDS,
  WORKDAY_START_SECONDS,
  WORK_DAYS,
} from "@/config/work-hours";
import { tashkentParts } from "@/lib/dates";

/**
 * Минуты опоздания для времени прихода (по Ташкенту).
 *
 * - до 09:05:00 включительно: 0 (вовремя);
 * - позже: полные минуты от 09:00, округление вниз
 *   (09:05:01 → 5, 09:20 → 20, 10:00 → 60);
 * - в выходной опоздания нет.
 */
export function lateMinutes(checkInAt: Date): number {
  const { weekday, secondsOfDay } = tashkentParts(checkInAt);
  if (!WORK_DAYS.includes(weekday)) return 0;
  if (secondsOfDay <= LATE_THRESHOLD_SECONDS) return 0;
  return Math.floor((secondsOfDay - WORKDAY_START_SECONDS) / 60);
}

/** Уже после 09:05:00 в рабочий день: с этого момента неотметившиеся считаются опоздавшими. */
export function isPastLateThreshold(now: Date): boolean {
  const { weekday, secondsOfDay } = tashkentParts(now);
  return WORK_DAYS.includes(weekday) && secondsOfDay > LATE_THRESHOLD_SECONDS;
}
