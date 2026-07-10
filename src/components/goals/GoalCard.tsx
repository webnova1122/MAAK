"use client";

import { format } from "date-fns";
import { motion } from "framer-motion";
import { cn } from "@/lib/cn";
import { Chip } from "@/components/ui/kit";
import { buzz } from "@/lib/haptics";
import type { GoalProgress } from "@/lib/goals/engine";

/** a goal, at a glance: ring, pace, next unit, the dose */
export function GoalCard({
  gp,
  onTap,
}: {
  gp: GoalProgress;
  onTap: () => void;
}) {
  const { goal } = gp;
  const R = 24;
  const C = 2 * Math.PI * R;
  const behind = gp.status === "behind";

  return (
    <motion.button
      whileTap={{ scale: 0.98 }}
      onClick={() => {
        buzz(6);
        onTap();
      }}
      className={cn(
        "flex w-full items-center gap-4 rounded-2xl border bg-ink-2 p-4 text-left",
        behind ? "border-bad-2/40" : "border-bone/8",
      )}
    >
      {/* ring */}
      <div className="relative shrink-0" style={{ width: 58, height: 58 }}>
        <svg width="58" height="58" className="-rotate-90">
          <circle cx="29" cy="29" r={R} fill="none" stroke="var(--color-ink-3)" strokeWidth="4.5" />
          <circle
            cx="29"
            cy="29"
            r={R}
            fill="none"
            stroke={behind ? "var(--color-bad-2)" : "var(--color-gold)"}
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeDasharray={`${C * Math.max(0.01, gp.pct)} ${C}`}
            style={{ transition: "stroke-dasharray 0.7s ease" }}
          />
        </svg>
        <span className="tnum absolute inset-0 flex items-center justify-center font-mono text-xs text-bone">
          {Math.round(gp.pct * 100)}%
        </span>
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate font-display text-lg font-semibold tracking-tight">
            {goal.title}
          </span>
          <Chip tone={behind ? "bad" : gp.status === "ahead" ? "gold" : "dim"}>
            {gp.status === "on" ? "on pace" : gp.paceLine.split(" ·")[0]}
          </Chip>
        </div>
        <p className="tnum mt-0.5 truncate font-mono text-[11px] text-dim">
          {gp.doseLine}
        </p>
        <p className="tnum mt-0.5 truncate font-mono text-[10px] text-dim-ink">
          {gp.nextItems[0] ? `next: ${gp.nextItems[0].title}` : "path done"}
          {goal.deadline
            ? ` · by ${format(new Date(goal.deadline + "T12:00:00"), "d MMM")}`
            : ""}
        </p>
      </div>
    </motion.button>
  );
}
