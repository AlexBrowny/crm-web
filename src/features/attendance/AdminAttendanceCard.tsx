import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Avatar } from "@/components/Avatar";
import { formatTime } from "@/lib/dates";
import type { TodaySummary } from "./service";

interface AdminAttendanceCardProps {
  summary: TodaySummary;
}

/** Для админа: кто сегодня не отметился после 9:05 и кто пришёл с опозданием. */
export async function AdminAttendanceCard({ summary }: AdminAttendanceCardProps) {
  const t = await getTranslations("attendance.admin");

  return (
    <section className="glass rounded-[1.75rem] p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold">{t("title")}</h2>
        <p className="text-sm text-slate-500">
          {t("present", { checked: summary.checkedIn, expected: summary.expected })}
        </p>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-2">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <AlertTriangle
              className={`size-4 ${summary.pastThreshold && summary.missing.length > 0 ? "text-rose-600" : "text-slate-400"}`}
              aria-hidden
            />
            {t("missingTitle")}
            {summary.pastThreshold ? (
              <span className="rounded-full bg-rose-100 px-2 py-0.5 text-xs text-rose-700">
                {summary.missing.length}
              </span>
            ) : null}
          </h3>

          {!summary.pastThreshold ? (
            <p className="mt-3 text-sm text-slate-500">{t("beforeThreshold")}</p>
          ) : summary.missing.length === 0 ? (
            <p className="mt-3 flex items-center gap-2 text-sm text-emerald-700">
              <CheckCircle2 className="size-4" aria-hidden />
              {t("missingEmpty")}
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {summary.missing.map((person) => (
                <li
                  key={person.id}
                  className="flex items-center gap-3 rounded-2xl bg-rose-50/80 px-3 py-2 ring-1 ring-rose-100"
                >
                  <Avatar name={person.name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{person.name}</p>
                    <p className="truncate text-xs text-slate-500">{person.position}</p>
                  </div>
                  <span className="text-xs font-medium text-slate-600">
                    {person.deskCode ?? t("noDesk")}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <h3 className="text-sm font-semibold">{t("lateTitle")}</h3>
          {summary.late.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">{t("lateEmpty")}</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {summary.late.map((person) => (
                <li
                  key={person.id}
                  className="flex items-center gap-3 rounded-2xl bg-amber-50/80 px-3 py-2 ring-1 ring-amber-100"
                >
                  <Avatar name={person.name} size="sm" />
                  <p className="min-w-0 flex-1 truncate text-sm font-semibold">{person.name}</p>
                  <span className="text-xs font-medium text-amber-800">
                    {t("lateItem", {
                      minutes: person.lateMinutes,
                      time: formatTime(person.checkInAt),
                    })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
