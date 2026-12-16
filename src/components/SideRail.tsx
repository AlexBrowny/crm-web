"use client";

import { Building2, ClipboardList, Home, LayoutGrid, Users } from "lucide-react";
import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";

const ITEMS = [
  { href: "/", key: "home", Icon: Home },
  { href: "/office", key: "office", Icon: LayoutGrid },
  { href: "/requests", key: "requests", Icon: ClipboardList },
  { href: "/clients", key: "clients", Icon: Building2 },
  { href: "/employees", key: "employees", Icon: Users },
] as const;

/** Узкая боковая панель: чёрный круг плавно переезжает между иконками. */
export function SideRail() {
  const t = useTranslations("nav");
  const pathname = usePathname();

  return (
    <aside className="hidden lg:flex lg:flex-col lg:gap-3">
      {ITEMS.map(({ href, key, Icon }) => {
        const isActive =
          href === "/" ? pathname === "/" : pathname.startsWith(href);
        return (
          <motion.div key={href} whileHover={{ y: -3, scale: 1.06 }} whileTap={{ scale: 0.92 }}>
            <Link
              href={href}
              title={t(key)}
              aria-label={t(key)}
              aria-current={isActive ? "page" : undefined}
              className={`icon-btn relative ${isActive ? "text-white" : ""}`}
            >
              {isActive ? (
                <motion.span
                  layoutId="rail-pill"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  className="absolute inset-0 rounded-full bg-slate-950 shadow-lg shadow-slate-950/25"
                />
              ) : null}
              <Icon className="relative z-10 size-[18px]" aria-hidden />
            </Link>
          </motion.div>
        );
      })}
    </aside>
  );
}
