"use client";

import Lenis from "lenis";
import { MotionConfig, useReducedMotion } from "motion/react";
import { useEffect, type ReactNode } from "react";

/** Плавная прокрутка (Lenis). При «уменьшить движение» не включается. */
function useSmoothScroll(enabled: boolean): void {
  useEffect(() => {
    if (!enabled) return;

    const lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    let frameId = requestAnimationFrame(function tick(time: number) {
      lenis.raf(time);
      frameId = requestAnimationFrame(tick);
    });

    return () => {
      cancelAnimationFrame(frameId);
      lenis.destroy();
    };
  }, [enabled]);
}

interface MotionProviderProps {
  children: ReactNode;
}

/** Общие настройки анимаций для всего сайта. */
export function MotionProvider({ children }: MotionProviderProps) {
  const prefersReducedMotion = useReducedMotion();
  useSmoothScroll(!prefersReducedMotion);

  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
