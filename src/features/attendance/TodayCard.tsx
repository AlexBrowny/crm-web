import { CheckCircle2, Clock } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { formatTime } from "@/lib/dates";
import { AttendanceButton } from "./AttendanceButton";
import type { Workday } from "./service";

interface TodayCardProps {
  workday: Workday | null;
}

/** «Мой день»: когда пришёл, опоздание и кнопка «Закончить работу». */
export async function TodayCard({ workday }: TodayCardProps) {
  const t = await getTranslations("attendance.today");

  return (
    <section className="glass lift rounded-[1.75rem] p-6">
      <h2 className="text-lg font-semibold">{t("title")}</h2>

      {!workday ? (
        <div className="mt-4 space-y-4">
          <p className="text-sm text-slate-600">{t("notCheckedIn")}</p>
          <AttendanceButton kind="check-in" />
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 text-2xl font-bold tabular-nums">
              <Clock className="size-5 text-slate-400" aria-hidden />
              {t("cameAt", { time: formatTime(workday.checkInAt) })}
            </span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                workday.lateMinutes > 0
                  ? "bg-rose-100 text-rose-700"
                  : "bg-emerald-100 text-emerald-700"
              }`}
            >
              {workday.lateMinutes > 0
                ? t("late", { minutes: workday.lateMinutes })
                : t("onTime")}
            </span>
          </div>

          {workday.checkOutAt ? (
            <p className="flex items-center gap-2 text-sm text-slate-600">
              <CheckCircle2 className="size-4 text-emerald-600" aria-hidden />
              {t("ended", { time: formatTime(workday.checkOutAt) })}
            </p>
          ) : (
            <AttendanceButton kind="check-out" />
          )}
        </div>
      )}
    </section>
  );
}
