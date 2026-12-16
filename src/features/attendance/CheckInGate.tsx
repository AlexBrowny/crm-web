import { Armchair, Monitor } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { FadeIn } from "@/components/motion/FadeIn";
import { AttendanceButton } from "./AttendanceButton";
import { LiveClock } from "./LiveClock";
import type { UserDesk } from "./service";

interface CheckInGateProps {
  name: string;
  desk: UserDesk | null;
}

/**
 * Экран «Я пришёл»: сотрудник видит своё рабочее место и не может перейти
 * к остальным разделам, пока не отметит приход.
 */
export async function CheckInGate({ name, desk }: CheckInGateProps) {
  const t = await getTranslations("attendance.gate");

  return (
    <FadeIn className="mx-auto flex max-w-xl flex-col items-center gap-8 py-6 text-center">
      <div>
        <h1 className="text-4xl font-bold tracking-tight">{t("greeting", { name })}</h1>
        <p className="mt-3 text-slate-600">{t("hint")}</p>
      </div>

      <section className="glass w-full rounded-[1.75rem] p-6">
        <h2 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
          {t("deskTitle")}
        </h2>
        {desk ? (
          <div className="mt-4 flex justify-center gap-4">
            <div className="flex items-center gap-3 rounded-2xl bg-white/80 px-5 py-4 shadow-sm">
              <Armchair className="size-6 text-slate-400" aria-hidden />
              <div className="text-left">
                <p className="text-xs text-slate-500">{t("deskCode")}</p>
                <p className="text-2xl font-bold">{desk.code}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-2xl bg-white/80 px-5 py-4 shadow-sm">
              <Monitor className="size-6 text-slate-400" aria-hidden />
              <div className="text-left">
                <p className="text-xs text-slate-500">{t("pcCode")}</p>
                <p className="text-2xl font-bold">{desk.pcCode ?? "—"}</p>
              </div>
            </div>
          </div>
        ) : (
          <p className="mt-3 text-sm text-slate-600">{t("noDesk")}</p>
        )}
      </section>

      <LiveClock />
      <AttendanceButton kind="check-in" large />
      <p className="text-xs text-slate-500">{t("rule")}</p>
    </FadeIn>
  );
}
