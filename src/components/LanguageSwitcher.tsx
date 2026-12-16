"use client";

import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing, type AppLocale } from "@/i18n/routing";

const LABELS: Record<AppLocale, string> = { ru: "RU", uz: "UZ" };

interface LanguageSwitcherProps {
  tone?: "light" | "dark";
}

export function LanguageSwitcher({ tone = "light" }: LanguageSwitcherProps) {
  const t = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  const frame =
    tone === "dark"
      ? "bg-white/10 text-white ring-white/20"
      : "bg-white text-slate-700 ring-slate-200";

  return (
    <div
      role="group"
      aria-label={t("language")}
      className={`inline-flex rounded-full p-0.5 text-xs font-semibold ring-1 ${frame}`}
    >
      {routing.locales.map((code) => {
        const isCurrent = code === locale;
        return (
          <button
            key={code}
            type="button"
            disabled={isPending}
            aria-pressed={isCurrent}
            onClick={() =>
              startTransition(() => router.replace(pathname, { locale: code }))
            }
            className={`rounded-full px-3 py-1 transition-colors ${
              isCurrent
                ? "bg-indigo-600 text-white"
                : "opacity-70 hover:opacity-100"
            }`}
          >
            {LABELS[code]}
          </button>
        );
      })}
    </div>
  );
}
