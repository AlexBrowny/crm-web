"use client";

import { Loader2 } from "lucide-react";
import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { loginAction } from "./actions";
import { INITIAL_LOGIN_STATE } from "./types";

const fieldClass =
  "mt-1.5 w-full rounded-2xl border-0 bg-white/85 px-4 py-3 text-sm shadow-sm ring-1 ring-white transition focus:ring-2 focus:ring-slate-950 focus:outline-none";

export function LoginForm() {
  const t = useTranslations("login");
  const [state, formAction, isPending] = useActionState(
    loginAction,
    INITIAL_LOGIN_STATE,
  );

  return (
    <motion.form
      action={formAction}
      className="space-y-5"
      initial="hidden"
      animate="visible"
      variants={{ visible: { transition: { staggerChildren: 0.08 } } }}
    >
      <motion.div
        variants={{ hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0 } }}
      >
        <label htmlFor="username" className="text-sm font-medium text-slate-700">
          {t("username")}
        </label>
        <input
          id="username"
          name="username"
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
          defaultValue={state.username}
          className={fieldClass}
        />
      </motion.div>

      <motion.div
        variants={{ hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0 } }}
      >
        <label htmlFor="password" className="text-sm font-medium text-slate-700">
          {t("password")}
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={fieldClass}
        />
      </motion.div>

      {state.error && !isPending ? (
        // Сообщение «встряхивается» при каждой неудачной попытке
        <motion.p
          role="alert"
          initial={{ opacity: 0, x: 0 }}
          animate={{ opacity: 1, x: [0, -10, 10, -6, 6, 0] }}
          transition={{ duration: 0.5 }}
          className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-200"
        >
          {t(`errors.${state.error}`)}
        </motion.p>
      ) : null}

      <motion.button
        type="submit"
        disabled={isPending}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        variants={{ hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0 } }}
        className="flex w-full items-center justify-center gap-2 rounded-full bg-slate-950 px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-slate-950/25 disabled:opacity-70"
      >
        {isPending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
        {isPending ? t("submitting") : t("submit")}
      </motion.button>
    </motion.form>
  );
}

