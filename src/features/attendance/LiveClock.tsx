"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { OFFICE_TIME_ZONE } from "@/lib/dates";
import { isPastLateThreshold } from "./lateness";

const timeFormat = new Intl.DateTimeFormat("ru-RU", {
  timeZone: OFFICE_TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

/**
 * Живые часы по Ташкенту и подсказка, как запишется приход прямо сейчас.
 * Это только подсказка: настоящее время и опоздание считает сервер.
 */
export function LiveClock() {
  const t = useTranslations("attendance.gate");
  // До первой отрисовки в браузере время неизвестно: так сервер и браузер не расходятся
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const late = now ? isPastLateThreshold(now) : false;

  return (
    <div className="text-center">
      <p className="text-5xl font-bold tracking-tight tabular-nums" aria-live="off">
        {now ? timeFormat.format(now) : "--:--:--"}
      </p>
      {now ? (
        <p
          className={`mt-2 inline-block rounded-full px-4 py-1 text-sm font-medium ${
            late ? "bg-rose-100 text-rose-700" : "bg-emerald-100 text-emerald-700"
          }`}
        >
          {late ? t("clockLate") : t("clockOnTime")}
        </p>
      ) : null}
    </div>
  );
}
