"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { motion, useAnimate } from "framer-motion";
import { cn } from "@/lib/cn";
import { SectionLabel } from "@/components/ui/kit";
import { buzz } from "@/lib/haptics";
import { useApp } from "@/lib/store";
import { witnessFor } from "@/components/goals/GoalSheet";
import type { GoalProgress, MoveTodayItem } from "@/lib/goals/engine";
import type { DayInstance } from "@/lib/useDay";

/**
 * "move these today" — the goal units that must happen today, outside any
 * block. Swipe right = done. Each one shows exactly how much closer it
 * takes you.
 */
export function MoveToday({
  items,
  behindGoals,
  instances,
  now,
  onOpenGoal,
}: {
  items: MoveTodayItem[];
  behindGoals: GoalProgress[];
  instances: DayInstance[];
  now: Date;
  onOpenGoal: (goalId: string) => void;
}) {
  const worst = behindGoals[0];

  if (items.length === 0 && !worst) return null;

  return (
    <div className="mt-6">
      <SectionLabel className="mb-1.5">move these today</SectionLabel>

      {worst && (
        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => onOpenGoal(worst.goal.id)}
          className="mb-2 flex w-full items-center gap-2 rounded-full border border-bad-2/50 bg-bad/10 px-4 py-2"
        >
          <span className="h-1.5 w-1.5 animate-breathe rounded-full bg-bad-2" />
          <span className="tnum min-w-0 truncate font-mono text-[11px] text-bad-2">
            {worst.paceLine} — {worst.goal.title}
          </span>
        </motion.button>
      )}

      <div className="space-y-1.5">
        {items.map((m) => (
          <MoveRow key={m.item.id} m={m} instances={instances} now={now} onOpenGoal={onOpenGoal} />
        ))}
      </div>
    </div>
  );
}

export function NoGoalLine() {
  return (
    <Link
      href="/goals"
      className="mt-6 block text-center font-mono text-[11px] text-dim-ink transition-colors hover:text-gold"
    >
      no goal pulling you · set one →
    </Link>
  );
}

function MoveRow({
  m,
  instances,
  now,
  onOpenGoal,
}: {
  m: MoveTodayItem;
  instances: DayInstance[];
  now: Date;
  onOpenGoal: (goalId: string) => void;
}) {
  const { advanceItem } = useApp();
  const [scope, animateEl] = useAnimate();

  return (
    <div className="relative overflow-hidden rounded-xl">
      <div className="absolute inset-0 flex items-center rounded-xl bg-vital/20 pl-4">
        <Check size={15} className="text-vital-2" />
        <span className="ml-2 font-mono text-[10px] uppercase tracking-wider text-vital-2">
          advanced
        </span>
      </div>
      <motion.button
        ref={scope}
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={{ left: 0, right: 0.5 }}
        onDragEnd={(_, info) => {
          if (info.offset.x > 90) {
            buzz([40, 60, 40]);
            void animateEl(scope.current, { x: 400, opacity: 0 }, { duration: 0.25 });
            setTimeout(
              () =>
                void advanceItem(m.item.id, witnessFor(instances, m.goal.id), now),
              180,
            );
          }
        }}
        onClick={() => onOpenGoal(m.goal.id)}
        whileTap={{ scale: 0.985 }}
        className={cn(
          "relative flex w-full items-center gap-3 rounded-xl border bg-ink-2 px-3.5 py-3 text-left",
          m.behind ? "border-bad-2/30" : "border-bone/8",
        )}
      >
        <span
          className={cn(
            "shrink-0 rounded-full border px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider",
            m.behind ? "border-bad-2/50 text-bad-2" : "border-gold/40 text-gold",
          )}
        >
          {m.goal.title}
        </span>
        <span className="min-w-0 flex-1 truncate text-sm text-bone">
          {m.item.title}
        </span>
        <span className="tnum shrink-0 font-mono text-[10px] text-dim">
          +{Math.round(m.deltaPct * 1000) / 10}%
        </span>
        <span className="shrink-0 font-mono text-[9px] uppercase tracking-wider text-dim-ink">
          swipe →
        </span>
      </motion.button>
    </div>
  );
}
