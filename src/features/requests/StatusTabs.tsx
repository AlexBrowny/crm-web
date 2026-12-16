"use client";

import { motion } from "motion/react";
import { Link } from "@/i18n/navigation";
import type { StatusFilter } from "./service";

export interface StatusTab {
  key: StatusFilter;
  label: string;
  count: number;
}

interface StatusTabsProps {
  tabs: StatusTab[];
  current: StatusFilter;
}

/** Фильтр по статусу: чёрная «таблетка» плавно переезжает между вкладками. */
export function StatusTabs({ tabs, current }: StatusTabsProps) {
  return (
    <div className="flex flex-wrap gap-1 rounded-full bg-white/60 p-1 ring-1 ring-white">
      {tabs.map((tab) => {
        const isActive = tab.key === current;
        return (
          <Link
            key={tab.key}
            href={{
              pathname: "/requests",
              query: tab.key === "all" ? {} : { status: tab.key },
            }}
            aria-current={isActive ? "page" : undefined}
            scroll={false}
            className={`relative rounded-full px-4 py-2 text-sm font-medium transition-colors ${
              isActive ? "text-white" : "text-slate-600 hover:text-slate-950"
            }`}
          >
            {isActive ? (
              <motion.span
                layoutId="status-pill"
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
                className="absolute inset-0 rounded-full bg-slate-950 shadow-lg shadow-slate-950/20"
              />
            ) : null}
            <span className="relative z-10 flex items-center gap-2">
              {tab.label}
              <span
                className={`rounded-full px-1.5 text-xs ${
                  isActive ? "bg-white/20" : "bg-slate-950/5"
                }`}
              >
                {tab.count}
              </span>
            </span>
          </Link>
        );
      })}
    </div>
  );
}
