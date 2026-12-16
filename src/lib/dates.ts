/** Все даты в интерфейсе показываем по времени Ташкента (SPEC). */
export const OFFICE_TIME_ZONE = "Asia/Tashkent";

const INTL_LOCALES: Record<string, string> = { ru: "ru-RU", uz: "uz-UZ" };

export function formatDate(date: Date, locale: string): string {
  return new Intl.DateTimeFormat(INTL_LOCALES[locale] ?? "ru-RU", {
    timeZone: OFFICE_TIME_ZONE,
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

/** Дата из поля `<input type="date">` (ГГГГ-ММ-ДД) → конец этого дня по Ташкенту. */
export function endOfDayInTashkent(dateInput: string): Date {
  return new Date(`${dateInput}T23:59:59+05:00`);
}

/** Время «чч:мм» по Ташкенту, 24-часовой формат. */
export function formatTime(date: Date): string {
  return new Intl.DateTimeFormat("ru-RU", {
    timeZone: OFFICE_TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

const WEEKDAYS: Readonly<Record<string, number>> = {
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
  Sun: 7,
};

export interface TashkentParts {
  /** Дата ГГГГ-ММ-ДД по Ташкенту */
  date: string;
  /** День недели: 1 = понедельник … 7 = воскресенье */
  weekday: number;
  /** Секунд с начала суток по Ташкенту */
  secondsOfDay: number;
}

/** Дата, день недели и время суток по Ташкенту (в Ташкенте нет перехода на летнее время). */
export function tashkentParts(at: Date): TashkentParts {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: OFFICE_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(at);

  const pick = (type: string): string => parts.find((part) => part.type === type)?.value ?? "";

  return {
    date: `${pick("year")}-${pick("month")}-${pick("day")}`,
    weekday: WEEKDAYS[pick("weekday")] ?? 1,
    secondsOfDay:
      Number(pick("hour")) * 3600 + Number(pick("minute")) * 60 + Number(pick("second")),
  };
}

/** Обратное преобразование: Date → ГГГГ-ММ-ДД для поля даты. */
export function toDateInputValue(date: Date | null): string {
  if (!date) return "";
  // en-CA даёт формат ГГГГ-ММ-ДД
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: OFFICE_TIME_ZONE,
  }).format(date);
}
