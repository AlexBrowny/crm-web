"use client";

import { animate, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";

interface CountUpProps {
  value: number;
}

/** Число, которое «набегает» от нуля до значения. */
export function CountUp({ value }: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const node = ref.current;
    if (!node || prefersReducedMotion) return;

    const controls = animate(0, value, {
      duration: 1.2,
      ease: "easeOut",
      onUpdate: (current) => {
        node.textContent = String(Math.round(current));
      },
    });
    return () => controls.stop();
  }, [value, prefersReducedMotion]);

  return <span ref={ref}>{value}</span>;
}
