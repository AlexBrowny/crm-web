"use client";

import { motion } from "motion/react";
import { Avatar } from "./Avatar";

interface AvatarStripProps {
  names: string[];
}

/** Ряд аватаров: «выскакивают» по очереди, при наведении подпрыгивают. */
export function AvatarStrip({ names }: AvatarStripProps) {
  return (
    <div className="flex -space-x-2">
      {names.map((name, index) => (
        <motion.div
          key={name}
          initial={{ opacity: 0, scale: 0.3, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{
            type: "spring",
            stiffness: 380,
            damping: 18,
            delay: 0.35 + index * 0.06,
          }}
          whileHover={{ y: -8, scale: 1.18, zIndex: 10 }}
          className="relative"
          title={name}
        >
          <Avatar name={name} />
        </motion.div>
      ))}
    </div>
  );
}
