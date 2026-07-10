"use client";

import { motion } from "framer-motion";
import { fmtDuration, fmtMin } from "@/lib/time";
import type { DayInstance } from "@/lib/useDay";

/**
 * The orb — the center of Today. One commitment, one ring, one number.
 * Active: the ring drains as the window passes. Next: it breathes until
 * the window opens.
 */
export function NowOrb({
  current,
  next,
  nowMin,
  onTap,
}: {
  current?: DayInstance;
  next?: DayInstance;
  nowMin: number;
  onTap: (inst: DayInstance) => void;
}) {
  const inst = current ?? next;
  if (!inst) return null;

  const isNow = Boolean(current);
  const R = 92;
  const C = 2 * Math.PI * R;

  let frac = 1;
  if (isNow && inst.startMin !== undefined && inst.endMin !== undefined) {
    frac = Math.max(
      0.02,
      (inst.endMin - nowMin) / (inst.endMin - inst.startMin),
    );
  }

  const big =
    inst.startMin === undefined
      ? "today"
      : isNow
        ? fmtDuration(Math.max(1, inst.endMin! - nowMin))
        : fmtDuration(Math.max(1, inst.startMin - nowMin));

  return (
    <motion.button
      onClick={() => onTap(inst)}
      whileTap={{ scale: 0.96 }}
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: "spring", damping: 22, stiffness: 240 }}
      className="relative mx-auto block"
      style={{ width: 230, height: 230 }}
      aria-label={`${isNow ? "now" : "next"}: ${inst.title}`}
    >
      {/* ambient glow */}
      <div
        className="absolute inset-0 rounded-full opacity-60"
        style={{
          background:
            "radial-gradient(circle at 50% 38%, rgb(230 169 60 / 0.16), transparent 62%)",
        }}
      />

      <svg viewBox="0 0 230 230" className="absolute inset-0 -rotate-90">
        <circle
          cx="115"
          cy="115"
          r={R}
          fill="none"
          stroke="var(--color-ink-3)"
          strokeWidth="7"
        />
        <motion.circle
          cx="115"
          cy="115"
          r={R}
          fill="none"
          stroke="var(--color-gold)"
          strokeWidth="7"
          strokeLinecap="round"
          animate={{
            strokeDasharray: `${C * frac} ${C * (1 - frac)}`,
            opacity: isNow ? 1 : [0.45, 0.85, 0.45],
          }}
          transition={
            isNow
              ? { duration: 0.8, ease: "easeOut" }
              : { opacity: { duration: 2.8, repeat: Infinity } }
          }
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center px-8">
        <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-dim">
          {isNow ? "now" : "next"}
        </span>
        <span className="mt-1 line-clamp-2 text-center font-display text-2xl font-bold leading-tight tracking-tight text-bone">
          {inst.title}
        </span>
        {inst.goal?.next && (
          <span className="tnum mt-1 max-w-full truncate font-mono text-[10px] text-gold">
            today: {inst.goal.next.title}
          </span>
        )}
        <span className="tnum mt-2 font-mono text-3xl text-gold">{big}</span>
        <span className="tnum mt-1 font-mono text-[10px] text-dim-ink">
          {inst.startMin !== undefined
            ? `${fmtMin(inst.startMin)} – ${fmtMin(inst.endMin!)}`
            : "before the day ends"}
          {!isNow && inst.startMin !== undefined ? " · until start" : ""}
        </span>
      </div>
    </motion.button>
  );
}
