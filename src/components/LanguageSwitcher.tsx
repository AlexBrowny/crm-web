"use client";

import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing, type AppLocale } from "@/i18n/routing";

const LABELS: Record<AppLocale, string> = { ru: "RU", uz: "UZ" };

export function LanguageSwitcher() {
  const t = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  return (
    <div
      role="group"
      aria-label={t("language")}
      className="inline-flex rounded-full bg-white/85 p-1 text-xs font-semibold text-slate-600 shadow-[0_4px_14px_rgb(70_85_140/0.1)] ring-1 ring-white"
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
            className={`rounded-full px-3 py-1.5 transition-colors ${
              isCurrent ? "bg-slate-950 text-white" : "hover:text-slate-950"
            }`}
          >
            {LABELS[code]}
          </button>
        );
      })}
    </div>
  );
}
