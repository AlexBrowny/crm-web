"use client";

import { motion, type HTMLMotionProps, type Variants } from "motion/react";

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

const containerVariants: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 22, scale: 0.98 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.5, ease: EASE_OUT },
  },
};

const rowVariants: Variants = {
  hidden: { opacity: 0, x: -18 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.4, ease: EASE_OUT },
  },
};

/** Контейнер: дети появляются по очереди. */
export function Stagger(props: HTMLMotionProps<"div">) {
  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={containerVariants}
      {...props}
    />
  );
}

/** Элемент внутри Stagger: выплывает снизу. */
export function StaggerItem(props: HTMLMotionProps<"div">) {
  return <motion.div variants={itemVariants} {...props} />;
}

/** То же для тела таблицы и её строк. */
export function StaggerBody(props: HTMLMotionProps<"tbody">) {
  return (
    <motion.tbody
      initial="hidden"
      animate="visible"
      variants={containerVariants}
      {...props}
    />
  );
}

export function StaggerRow(props: HTMLMotionProps<"tr">) {
  return <motion.tr variants={rowVariants} {...props} />;
}
