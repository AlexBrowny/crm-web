"use client";

import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from "motion/react";
import { useEffect } from "react";

/**
 * Живой фон: три цветных пятна медленно плавают и слегка
 * смещаются за курсором (параллакс).
 */
export function AmbientBackground() {
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothX = useSpring(pointerX, { stiffness: 40, damping: 22 });
  const smoothY = useSpring(pointerY, { stiffness: 40, damping: 22 });

  const farX = useTransform(smoothX, (value) => value * -40);
  const farY = useTransform(smoothY, (value) => value * -40);
  const nearX = useTransform(smoothX, (value) => value * 70);
  const nearY = useTransform(smoothY, (value) => value * 70);

  useEffect(() => {
    function handleMove(event: PointerEvent) {
      pointerX.set(event.clientX / window.innerWidth - 0.5);
      pointerY.set(event.clientY / window.innerHeight - 0.5);
    }
    window.addEventListener("pointermove", handleMove, { passive: true });
    return () => window.removeEventListener("pointermove", handleMove);
  }, [pointerX, pointerY]);

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <motion.div style={{ x: farX, y: farY }} className="absolute top-[-8rem] left-[-6rem]">
        <motion.div
          animate={{ x: [0, 60, -20, 0], y: [0, 40, 80, 0], scale: [1, 1.15, 0.95, 1] }}
          transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
          className="size-[34rem] rounded-full bg-sky-400/35 blur-3xl"
        />
      </motion.div>

      <motion.div style={{ x: nearX, y: nearY }} className="absolute top-1/4 right-[-8rem]">
        <motion.div
          animate={{ x: [0, -70, 20, 0], y: [0, 60, -30, 0], scale: [1, 0.9, 1.12, 1] }}
          transition={{ duration: 26, repeat: Infinity, ease: "easeInOut" }}
          className="size-[30rem] rounded-full bg-rose-300/35 blur-3xl"
        />
      </motion.div>

      <motion.div style={{ x: farX, y: nearY }} className="absolute bottom-[-10rem] left-1/3">
        <motion.div
          animate={{ x: [0, 50, -60, 0], y: [0, -40, 20, 0], scale: [1, 1.1, 1, 1] }}
          transition={{ duration: 30, repeat: Infinity, ease: "easeInOut" }}
          className="size-[32rem] rounded-full bg-violet-300/35 blur-3xl"
        />
      </motion.div>
    </div>
  );
}
