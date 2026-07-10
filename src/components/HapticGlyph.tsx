"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/cn";
import { HAPTIC } from "@/lib/haptics";
import type { HapticPattern } from "@/lib/types";

/**
 * A haptic word rendered visually: dots are taps, dashes are pulses.
 * `playing` ripples them in sequence — the wrist, on a screen.
 */
export function HapticGlyph({
  pattern,
  playing = false,
  size = "md",
  className,
}: {
  pattern: HapticPattern;
  playing?: boolean;
  size?: "sm" | "md";
  className?: string;
}) {
  const glyph = HAPTIC[pattern].glyph.filter((g) => g !== "gap");
  const h = size === "sm" ? 5 : 7;

  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      {glyph.map((g, i) => (
        <motion.span
          key={i}
          className="rounded-full bg-gold"
          style={{
            height: h,
            width: g === "dash" ? h * 2.6 : h,
          }}
          animate={
            playing
              ? { opacity: [0.25, 1, 0.25], scale: [0.85, 1.15, 0.85] }
              : { opacity: 0.85, scale: 1 }
          }
          transition={
            playing
              ? { duration: 0.9, repeat: Infinity, delay: i * 0.22 }
              : undefined
          }
        />
      ))}
    </span>
  );
}
