"use client";

import { useEffect, useRef, useState } from "react";
import { format } from "date-fns";
import { motion } from "framer-motion";
import { MapPin } from "lucide-react";
import { Button, SectionLabel } from "@/components/ui/kit";
import { RecoveryRing } from "@/components/RecoveryRing";
import { NowOrb } from "@/components/today/NowOrb";
import { PulseTimeline } from "@/components/today/PulseTimeline";
import { NodeSheet } from "@/components/today/NodeSheet";
import { ConfrontationSheet } from "@/components/today/ConfrontationSheet";
import {
  useWitnessStamps,
  WitnessStamps,
} from "@/components/today/WitnessStamps";
import { MoveToday, NoGoalLine } from "@/components/goals/MoveToday";
import { GoalSheet } from "@/components/goals/GoalSheet";
import { useApp } from "@/lib/store";
import { useDay, type DayInstance } from "@/lib/useDay";
import type { Intent } from "@/lib/types";

export default function Today() {
  const day = useDay();
  const {
    now,
    nowMin,
    profile,
    bio,
    instances,
    contextEvents,
    bots,
    rank,
    confrontation,
    keptToday,
    totalToday,
    current,
    next,
    openDebts,
    intentDue,
    atMall,
    goalProgress,
    activeGoals,
    behindGoals,
    moveTodayItems,
    catchups,
  } = day;
  const { clearDebt } = useApp();

  const [nodeOpen, setNodeOpen] = useState<DayInstance | null>(null);
  const [confrontOpen, setConfrontOpen] = useState(false);
  const [goalOpen, setGoalOpen] = useState<string | null>(null);
  const autoConfronted = useRef<Set<string>>(new Set());
  const stamps = useWitnessStamps(instances, goalProgress);
  const openGp = goalProgress.find((gp) => gp.goal.id === goalOpen) ?? null;

  // a fresh unexplained break takes the screen — once. no cleanup:
  // the id guard makes this idempotent, and StrictMode's double-invoke
  // would cancel the only scheduled open.
  const confrontationId = confrontation?.id;
  useEffect(() => {
    if (confrontationId && !autoConfronted.current.has(confrontationId)) {
      autoConfronted.current.add(confrontationId);
      setTimeout(() => setConfrontOpen(true), 700);
    }
  }, [confrontationId]);

  if (!profile) return null;

  return (
    <div className="mx-auto max-w-xl">
      <WitnessStamps stamps={stamps} />

      {/* header — who, where he stands, what his body says */}
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-3xl font-bold tracking-tight">
            {profile.name}.
          </h1>
          <p className="tnum mt-1 font-mono text-xs text-dim">
            {format(now, "EEE d MMM")} ·{" "}
            <span className="text-gold">{rank.name}</span> ·{" "}
            <span className="text-bone">
              {keptToday}/{totalToday}
            </span>{" "}
            kept
          </p>
        </div>
        <RecoveryRing recovery={bio.recovery} size={58} />
      </div>

      {/* what you owe faces you first */}
      {openDebts.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 overflow-hidden rounded-2xl border border-gold/40 bg-gold/6"
        >
          {openDebts.map((d) => (
            <div key={d.id} className="flex items-center gap-3 px-4 py-3">
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-gold">
                owed
              </span>
              <span className="tnum min-w-0 flex-1 truncate text-sm text-bone">
                {d.title} · {d.minutes}m
              </span>
              <Button size="sm" variant="outline" onClick={() => clearDebt(d.id, now)}>
                Paid back
              </Button>
            </div>
          ))}
        </motion.div>
      )}

      {/* the orb */}
      <div className="mt-6">
        <NowOrb
          current={current}
          next={next}
          nowMin={nowMin}
          onTap={(i) => setNodeOpen(i)}
        />
      </div>

      {/* broken + unanswered → a red pull, always visible */}
      {confrontation && (
        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => setConfrontOpen(true)}
          className="mx-auto mt-4 flex items-center gap-2 rounded-full border-2 border-bad-2 bg-bad/10 px-4 py-2"
        >
          <span className="h-2 w-2 animate-breathe rounded-full bg-bad-2" />
          <span className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-bad-2">
            broken · answer for it
          </span>
        </motion.button>
      )}

      {/* impulse interception */}
      {intentDue && <IntentMoment intent={intentDue} atMall={atMall} now={now} />}

      {/* the goal units that must happen today */}
      {activeGoals.length > 0 ? (
        <MoveToday
          items={moveTodayItems}
          behindGoals={behindGoals}
          instances={instances}
          now={now}
          onOpenGoal={(id) => setGoalOpen(id)}
        />
      ) : (
        <NoGoalLine />
      )}

      {/* the day — a living line */}
      <div className="mt-8">
        <SectionLabel className="mb-1">the day</SectionLabel>
        <PulseTimeline
          instances={instances}
          contextEvents={contextEvents}
          nowMin={nowMin}
          now={now}
          onTap={(i) => setNodeOpen(i)}
        />
      </div>

      <NodeSheet
        inst={nodeOpen}
        onClose={() => setNodeOpen(null)}
        now={now}
        bots={bots}
        onConfront={() => setConfrontOpen(true)}
      />
      <ConfrontationSheet
        inst={confrontation ?? null}
        open={confrontOpen && Boolean(confrontation)}
        onClose={() => setConfrontOpen(false)}
        now={now}
        partnerName={profile.partnerName}
      />
      <GoalSheet
        gp={openGp}
        open={Boolean(goalOpen)}
        onClose={() => setGoalOpen(null)}
        now={now}
        instances={instances}
        catchups={catchups}
      />
    </div>
  );
}

function IntentMoment({
  intent,
  atMall,
  now,
}: {
  intent: Intent;
  atMall: boolean;
  now: Date;
}) {
  const { reviewIntent } = useApp();
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-4 rounded-2xl border border-gold/30 bg-ink-2 p-4"
    >
      <div className="flex items-baseline justify-between gap-3">
        <div className="min-w-0">
          <SectionLabel className="text-gold">still want it?</SectionLabel>
          <p className="mt-1 truncate font-display text-lg font-bold tracking-tight">
            {intent.label}
          </p>
          {atMall && (
            <p className="mt-0.5 flex items-center gap-1 font-mono text-[10px] text-dim">
              <MapPin size={11} className="text-gold" /> Riyadh Park · inferred
            </p>
          )}
        </div>
        <span className="tnum shrink-0 font-mono text-lg text-gold">
          {intent.amountSar.toLocaleString()}{" "}
          <span className="text-xs text-dim">SAR</span>
        </span>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <Button variant="outline" size="sm" onClick={() => reviewIntent(intent.id, "deferred", now)}>
          Tomorrow
        </Button>
        <Button size="sm" onClick={() => reviewIntent(intent.id, "dropped", now)}>
          Drop it
        </Button>
        <Button variant="ghost" size="sm" onClick={() => reviewIntent(intent.id, "done", now)}>
          Bought it
        </Button>
      </div>
    </motion.div>
  );
}
