"use client";

import { Layers } from "lucide-react";
import {
  motion,
  MotionConfig,
  useMotionValue,
  useSpring,
  useTransform,
} from "motion/react";
import { useTranslations } from "next-intl";
import type { PointerEvent } from "react";

const POINTS = ["point1", "point2", "point3"] as const;

/**
 * Левая часть входа: цветные световые пятна слегка следуют за курсором
 * (параллакс). При «уменьшить движение» всё статично.
 */
export function LoginBackdrop() {
  const t = useTranslations("login");
  const tCommon = useTranslations("common");

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothX = useSpring(pointerX, { stiffness: 60, damping: 20 });
  const smoothY = useSpring(pointerY, { stiffness: 60, damping: 20 });

  const farX = useTransform(smoothX, (value) => value * -30);
  const farY = useTransform(smoothY, (value) => value * -30);
  const nearX = useTransform(smoothX, (value) => value * 55);
  const nearY = useTransform(smoothY, (value) => value * 55);

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    pointerX.set((event.clientX - box.left) / box.width - 0.5);
    pointerY.set((event.clientY - box.top) / box.height - 0.5);
  }

  return (
    <MotionConfig reducedMotion="user">
      <div
        onPointerMove={handlePointerMove}
        className="relative hidden overflow-hidden p-12 lg:flex lg:flex-col lg:justify-between"
      >
        <motion.div
          aria-hidden
          style={{ x: farX, y: farY }}
          className="absolute -top-24 -left-24 size-96 rounded-full bg-sky-400/40 blur-3xl"
        />
        <motion.div
          aria-hidden
          style={{ x: nearX, y: nearY }}
          animate={{ scale: [1, 1.15, 1] }}
          transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -right-10 bottom-10 size-96 rounded-full bg-rose-300/50 blur-3xl"
        />
        <motion.div
          aria-hidden
          style={{ x: farX, y: nearY }}
          className="absolute top-1/2 left-1/3 size-64 rounded-full bg-violet-300/40 blur-3xl"
        />

        <p className="relative flex items-center gap-2.5 text-xl font-bold tracking-tight">
          <Layers className="size-7" aria-hidden />
          {tCommon("appName")}
        </p>

        <div className="relative">
          <motion.h2
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
            className="max-w-md text-5xl leading-[1.1] font-bold tracking-tight"
          >
            {t("tagline")}
          </motion.h2>
          <ul className="mt-8 space-y-3 text-slate-600">
            {POINTS.map((key, index) => (
              <motion.li
                key={key}
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 + index * 0.12, duration: 0.5 }}
                className="glass flex w-fit items-center gap-3 rounded-full px-5 py-2.5 text-sm font-medium text-slate-800"
              >
                <span className="size-2 rounded-full bg-slate-950" aria-hidden />
                {t(key)}
              </motion.li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-slate-500">© Ofis-CRM</p>
      </div>
    </MotionConfig>
  );
}
