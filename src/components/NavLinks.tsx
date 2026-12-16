"use client";

import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";

interface NavLinksProps {
  items: ReadonlyArray<{
    href: "/" | "/office" | "/requests" | "/clients" | "/employees";
    key: "home" | "office" | "requests" | "clients" | "employees";
  }>;
}

/** Верхние вкладки: чёрная «таблетка» плавно переезжает на выбранную вкладку. */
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
            className={`relative rounded-full px-5 py-2.5 text-sm font-medium transition-colors ${
              isActive ? "text-white" : "text-slate-600 hover:text-slate-950"
            }`}
          >
            {isActive ? (
              <motion.span
                layoutId="nav-pill"
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
                className="absolute inset-0 rounded-full bg-slate-950 shadow-lg shadow-slate-950/25"
              />
            ) : null}
            <span className="relative z-10">{t(key)}</span>
          </Link>
        );
      })}
    </nav>
  );
}
