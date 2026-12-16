"use client";

import { Loader2, LogIn, LogOut } from "lucide-react";
import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { checkInAction, checkOutAction, type AttendanceState } from "./actions";

interface AttendanceButtonProps {
  kind: "check-in" | "check-out";
  /** Крупная кнопка для экрана-заслонки */
  large?: boolean;
}

const INITIAL: AttendanceState = { error: null };

/** Кнопки «Я пришёл» и «Закончить работу». */
export function AttendanceButton({ kind, large = false }: AttendanceButtonProps) {
  const t = useTranslations("attendance");
  const isCheckIn = kind === "check-in";
  const [state, formAction, isPending] = useActionState(
    isCheckIn ? checkInAction : checkOutAction,
    INITIAL,
  );
  const Icon = isCheckIn ? LogIn : LogOut;

  return (
    <form action={formAction}>
      <motion.button
        type="submit"
        disabled={isPending}
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.96 }}
        className={`inline-flex items-center justify-center gap-3 rounded-full font-semibold text-white shadow-xl transition-colors disabled:opacity-70 ${
          isCheckIn
            ? "bg-slate-950 shadow-slate-950/30 hover:bg-slate-800"
            : "bg-rose-600 shadow-rose-600/30 hover:bg-rose-700"
        } ${large ? "px-10 py-5 text-xl" : "px-6 py-3 text-sm"}`}
      >
        {isPending ? (
          <Loader2 className={large ? "size-6 animate-spin" : "size-4 animate-spin"} aria-hidden />
        ) : (
          <Icon className={large ? "size-6" : "size-4"} aria-hidden />
        )}
        {isPending ? t("saving") : isCheckIn ? t("checkIn") : t("checkOut")}
      </motion.button>
      {state.error ? (
        <p role="alert" className="mt-3 text-sm text-rose-600">
          {t(`errors.${state.error}`)}
        </p>
      ) : null}
    </form>
  );
}
