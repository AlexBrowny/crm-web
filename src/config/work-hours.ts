/** Рабочее время офиса (SPEC, «Рабочий день и опоздания»). Меняется только здесь. */

/** Рабочий день начинается в 09:00. */
export const WORKDAY_START_SECONDS = 9 * 3600;

/** Допуск на опоздание: до 09:05:00 включительно приход считается вовремя. */
export const LATE_GRACE_MINUTES = 5;

/** Рабочие дни: 1 = понедельник … 5 = пятница. */
export const WORK_DAYS: readonly number[] = [1, 2, 3, 4, 5];

/** Первая секунда, после которой приход считается опозданием. */
export const LATE_THRESHOLD_SECONDS = WORKDAY_START_SECONDS + LATE_GRACE_MINUTES * 60;
