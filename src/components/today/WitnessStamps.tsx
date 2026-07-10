"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/cn";
import { buzz } from "@/lib/haptics";
import { fmtMin } from "@/lib/time";
import type { GoalProgress } from "@/lib/goals/engine";
import type { DayInstance } from "@/lib/useDay";

/**
 * Witness stamps — when maak sees something happen, it says so, physically.
 * A state flips (kept / broken / displaced) → a stamp lands over the screen
 * with a buzz, then settles away. The app comes to you.
 */

interface Stamp {
  id: string;
  word: string;
  detail: string;
  tone: "vital" | "bad" | "gold";
}

export function useWitnessStamps(
  instances: DayInstance[],
  goalProgress: GoalProgress[] = [],
): Stamp[] {
  const prev = useRef<Map<string, string> | null>(null);
  const prevGoals = useRef<Map<string, string> | null>(null);
  const [stamps, setStamps] = useState<Stamp[]>([]);

  // goal advances / achievements — the score moving, physically
  useEffect(() => {
    const key = (gp: GoalProgress) =>
      `${gp.doneUnits}:${gp.goal.achievedAt ?? ""}`;
    if (prevGoals.current === null) {
      prevGoals.current = new Map(goalProgress.map((gp) => [gp.goal.id, key(gp)]));
      return;
    }
    const fresh: Stamp[] = [];
    for (const gp of goalProgress) {
      const was = prevGoals.current.get(gp.goal.id);
      prevGoals.current.set(gp.goal.id, key(gp));
      if (was === undefined || was === key(gp)) continue;
      const [wasDone] = was.split(":");
      if (gp.goal.achievedAt && !was.endsWith(gp.goal.achievedAt)) {
        fresh.push({
          id: `${gp.goal.id}-achieved`,
          word: "achieved",
          detail: `${gp.goal.title} — ${gp.items.length}/${gp.items.length}`,
          tone: "gold",
        });
      } else if (gp.doneUnits > Number(wasDone)) {
        fresh.push({
          id: `${gp.goal.id}-${gp.doneUnits}`,
          word: "advanced",
          detail: `${gp.goal.title} · ${Math.round(gp.pct * 100)}%`,
          tone: "vital",
        });
      }
    }
    if (fresh.length > 0) {
      buzz(
        fresh.some((f) => f.word === "achieved")
          ? [45, 60, 45, 60, 120]
          : [45, 60, 45],
      );
      setStamps((s) => [...s, ...fresh].slice(-3));
      for (const f of fresh) {
        setTimeout(() => setStamps((s) => s.filter((x) => x.id !== f.id)), 2400);
      }
    }
  }, [goalProgress]);

  useEffect(() => {
    if (prev.current === null) {
      // first render — record silently, no stamps for old news
      prev.current = new Map(instances.map((i) => [i.id, i.state]));
      return;
    }
    const fresh: Stamp[] = [];
    for (const i of instances) {
      const was = prev.current.get(i.id);
      prev.current.set(i.id, i.state);
      if (was === undefined || was === i.state) continue;
      if (i.state === "kept") {
        fresh.push({
          id: `${i.id}-${i.state}`,
          word: "kept",
          detail: `${i.title}${i.keptAtMin !== undefined ? ` · ${fmtMin(i.keptAtMin)}` : ""}`,
          tone: "vital",
        });
      } else if (i.state === "broken" && !i.resolution) {
        fresh.push({
          id: `${i.id}-${i.state}`,
          word: "broken",
          detail: i.title,
          tone: "bad",
        });
      } else if (i.state === "displaced") {
        fresh.push({
          id: `${i.id}-${i.state}`,
          word: "displaced",
          detail: `${i.title} · ${i.displacedBy ?? ""}`,
          tone: "gold",
        });
      }
    }
    if (fresh.length > 0) {
      buzz(fresh.some((f) => f.tone === "bad") ? [70, 60, 70] : [45, 60, 45]);
      setStamps((s) => [...s, ...fresh].slice(-3));
      for (const f of fresh) {
        setTimeout(
          () => setStamps((s) => s.filter((x) => x.id !== f.id)),
          2400,
        );
      }
    }
  }, [instances]);

  return stamps;
}

export function WitnessStamps({ stamps }: { stamps: Stamp[] }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 top-20 z-[60] flex flex-col items-center gap-2">
      <AnimatePresence>
        {stamps.map((s) => (
          <motion.div
            key={s.id}
            initial={{ opacity: 0, scale: 1.25, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ type: "spring", damping: 18, stiffness: 400 }}
            className={cn(
              "flex items-center gap-2.5 rounded-full border-2 bg-ink/95 px-4 py-2 shadow-2xl backdrop-blur",
              s.tone === "vital" && "border-vital-2",
              s.tone === "bad" && "border-bad-2",
              s.tone === "gold" && "border-dashed border-gold",
            )}
          >
            <span
              className={cn(
                "font-mono text-[11px] font-bold uppercase tracking-[0.18em]",
                s.tone === "vital" && "text-vital-2",
                s.tone === "bad" && "text-bad-2",
                s.tone === "gold" && "text-gold",
              )}
            >
              {s.word}
            </span>
            <span className="tnum max-w-52 truncate font-mono text-[11px] text-bone">
              {s.detail}
            </span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
