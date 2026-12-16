"use client";

import { Home, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";

const ITEMS = [
  { href: "/", key: "home", Icon: Home },
  { href: "/employees", key: "employees", Icon: Users },
] as const;

/** Узкая боковая панель с круглыми иконками (только на широких экранах). */
export function SideRail() {
  const t = useTranslations("nav");
  const pathname = usePathname();

  return (
    <aside className="hidden lg:flex lg:flex-col lg:gap-3">
      {ITEMS.map(({ href, key, Icon }) => {
        const isActive =
          href === "/" ? pathname === "/" : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            title={t(key)}
            aria-label={t(key)}
            aria-current={isActive ? "page" : undefined}
            className={`icon-btn hover:-translate-y-0.5 ${isActive ? "icon-btn-active" : ""}`}
          >
            <Icon className="size-[18px]" aria-hidden />
          </Link>
        );
      })}
    </aside>
  );
}
