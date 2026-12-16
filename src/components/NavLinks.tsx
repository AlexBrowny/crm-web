"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";

interface NavLinksProps {
  items: ReadonlyArray<{ href: "/" | "/employees"; key: "home" | "employees" }>;
}

/** Верхние вкладки: активная выделена чёрной «таблеткой». */
export function NavLinks({ items }: NavLinksProps) {
  const t = useTranslations("nav");
  const pathname = usePathname();

  return (
    <nav className="flex items-center gap-1">
      {items.map(({ href, key }) => {
        const isActive =
          href === "/" ? pathname === "/" : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={isActive ? "page" : undefined}
            className={`rounded-full px-5 py-2.5 text-sm font-medium transition-colors ${
              isActive
                ? "bg-slate-950 text-white shadow-lg shadow-slate-950/20"
                : "text-slate-600 hover:bg-white/70"
            }`}
          >
            {t(key)}
          </Link>
        );
      })}
    </nav>
  );
}
