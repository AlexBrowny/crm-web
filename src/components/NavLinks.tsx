"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";

interface NavLinksProps {
  /** Раздел «Сотрудники» виден всем, но редактирует только админ */
  items: ReadonlyArray<{ href: "/" | "/employees"; key: "home" | "employees" }>;
}

export function NavLinks({ items }: NavLinksProps) {
  const t = useTranslations("nav");
  const pathname = usePathname();

  return (
    <nav className="flex gap-1">
      {items.map(({ href, key }) => {
        const isActive =
          href === "/" ? pathname === "/" : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={isActive ? "page" : undefined}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
              isActive
                ? "bg-indigo-50 text-indigo-700"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            {t(key)}
          </Link>
        );
      })}
    </nav>
  );
}
