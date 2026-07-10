"use client";

import { Check, MoveRight, X } from "lucide-react";
import { motion, useAnimate } from "framer-motion";
import { cn } from "@/lib/cn";
import { buzz } from "@/lib/haptics";
import { fmtMin } from "@/lib/time";
import { useApp } from "@/lib/store";
import type { CalendarEvent } from "@/lib/types";
import type { DayInstance } from "@/lib/useDay";

/**
 * The pulse timeline — the day as a living line, not a list.
 * A vertical pulse runs through every commitment; nodes fill gold as maak
 * witnesses them, scar red when broken, breathe while active. Swipe a task
 * right to confirm it. Tap anything for its evidence.
 */

type Row =
  | { kind: "inst"; at: number; inst: DayInstance }
  | { kind: "event"; at: number; event: CalendarEvent };

export function PulseTimeline({
  instances,
  contextEvents,
  nowMin,
  now,
  onTap,
}: {
  instances: DayInstance[];
  contextEvents: CalendarEvent[];
  nowMin: number;
  now: Date;
  onTap: (inst: DayInstance) => void;
}) {
  const rows: Row[] = [
    ...instances.map((inst) => ({
      kind: "inst" as const,
      at: inst.startMin ?? 23 * 60 + 58,
      inst,
    })),
    ...contextEvents.map((event) => ({
      kind: "event" as const,
      at: event.startMin,
      event,
    })),
  ].sort((a, b) => a.at - b.at);

  return (
    <div className="relative">
      {rows.map((row, i) => {
        const passed = row.at <= nowMin;
        const nextPassed = i + 1 < rows.length ? rows[i + 1].at <= nowMin : passed;
        return (
          <div key={row.kind === "inst" ? row.inst.id : row.event.id} className="flex gap-3">
            {/* the pulse rail */}
            <div className="relative flex w-9 shrink-0 flex-col items-center">
              {i > 0 && (
                <span
                  className={cn(
                    "absolute top-0 h-1/2 w-[2px] -translate-y-0",
                    passed ? "bg-gold/70" : "bg-bone/10",
                  )}
                />
              )}
              {i < rows.length - 1 && (
                <span
                  className={cn(
                    "absolute bottom-0 h-1/2 w-[2px]",
                    nextPassed ? "bg-gold/70" : "bg-bone/10",
                  )}
                />
              )}
              <span className="relative z-10 mt-5">
                {row.kind === "inst" ? (
                  <Node inst={row.inst} />
                ) : (
                  <span
                    className={cn(
                      "block h-2 w-2 rounded-full border",
                      passed ? "border-gold/50 bg-ink" : "border-bone/20 bg-ink",
                    )}
                  />
                )}
              </span>
            </div>

            {/* the row body */}
            {row.kind === "inst" ? (
              <InstRow inst={row.inst} now={now} onTap={onTap} />
            ) : (
              <div className={cn("flex-1 py-3", row.event.endMin <= nowMin && "opacity-45")}>
                <span className="tnum font-mono text-[10px] text-dim-ink">
                  {fmtMin(row.event.startMin)} · calendar
                </span>
                <p className="truncate text-sm text-dim">{row.event.title}</p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function Node({ inst }: { inst: DayInstance }) {
  const solid = inst.verify === "manual" || inst.verify === "bot";
  return (
    <motion.span
      key={inst.state}
      initial={{ scale: 0.4 }}
      animate={
        inst.state === "active"
          ? { scale: [1, 1.18, 1] }
          : { scale: 1 }
      }
      transition={
        inst.state === "active"
          ? { duration: 2, repeat: Infinity }
          : { type: "spring", damping: 14, stiffness: 400 }
      }
      className={cn(
        "flex h-7 w-7 items-center justify-center rounded-full border-2 bg-ink",
        inst.state === "kept" &&
          (solid
            ? "border-vital-2 text-vital-2"
            : "border-dashed border-vital-2/80 text-vital-2"),
        inst.state === "broken" && "border-bad-2 text-bad-2",
        inst.state === "displaced" && "border-dashed border-gold text-gold",
        inst.state === "watching" && "border-dashed border-dim/50 text-dim",
        inst.state === "active" && "border-gold text-gold",
        inst.state === "pending" && "border-bone/20 text-dim-ink",
      )}
    >
      {inst.state === "kept" && <Check size={13} strokeWidth={3} />}
      {inst.state === "broken" && <X size={13} strokeWidth={3} />}
      {inst.state === "displaced" && <MoveRight size={12} strokeWidth={2.6} />}
      {(inst.state === "pending" || inst.state === "watching") && (
        <span className="h-1.5 w-1.5 rounded-full bg-current" />
      )}
      {inst.state === "active" && (
        <span className="h-2 w-2 rounded-full bg-gold" />
      )}
    </motion.span>
  );
}

function InstRow({
  inst,
  now,
  onTap,
}: {
  inst: DayInstance;
  now: Date;
  onTap: (inst: DayInstance) => void;
}) {
  const { markManualKept } = useApp();
  const [scope, animateEl] = useAnimate();
  const swipable =
    inst.verify === "manual" && inst.state !== "kept" && !inst.resolution;

  const note = inst.resolution?.excuse
    ? `"${inst.resolution.excuse}"`
    : inst.evidence[inst.evidence.length - 1];

  const stateWord = inst.resolution?.choice === "excused"
    ? "excused"
    : inst.resolution?.choice === "debt"
      ? "owed"
      : inst.state === "kept"
        ? inst.keptAtMin !== undefined && inst.startMin !== undefined && inst.keptAtMin > (inst.endMin ?? 0)
          ? "kept late"
          : "kept"
        : inst.state;

  const stateCls =
    inst.state === "kept"
      ? "text-vital-2"
      : inst.state === "broken" && inst.resolution?.choice === "excused"
        ? "text-dim"
        : inst.state === "broken"
          ? "text-bad-2"
          : inst.state === "displaced"
            ? "text-gold"
            : inst.state === "active"
              ? "text-gold"
              : "text-dim-ink";

  return (
    <div className="relative flex-1 overflow-hidden">
      {swipable && (
        <div className="absolute inset-y-1 left-0 flex w-full items-center rounded-xl bg-vital/20 pl-4">
          <Check size={16} className="text-vital-2" />
          <span className="ml-2 font-mono text-[10px] uppercase tracking-wider text-vital-2">
            kept
          </span>
        </div>
      )}
      <motion.button
        ref={scope}
        drag={swipable ? "x" : false}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={{ left: 0, right: 0.5 }}
        onDragEnd={(_, info) => {
          if (swipable && info.offset.x > 90) {
            buzz([40, 40, 40]);
            void animateEl(scope.current, { x: 400, opacity: 0 }, { duration: 0.25 });
            setTimeout(() => void markManualKept(inst.id, inst.title, now), 180);
          }
        }}
        onClick={() => onTap(inst)}
        whileTap={{ scale: 0.985 }}
        className={cn(
          "relative block w-full rounded-xl py-3 pr-1 text-left",
          inst.state === "active" && "bg-gold/6 px-3 -ml-3",
          swipable && "bg-ink",
        )}
      >
        <span className="tnum font-mono text-[10px] text-dim-ink">
          {inst.startMin !== undefined ? fmtMin(inst.startMin) : "today"} ·{" "}
          <span className={cn("uppercase tracking-wider", stateCls)}>{stateWord}</span>
          {swipable && (
            <span className="text-dim-ink"> · swipe → to confirm</span>
          )}
        </span>
        <p
          className={cn(
            "truncate text-[15px]",
            inst.state === "broken" && !inst.resolution ? "text-bad-2" : "text-bone",
            inst.state === "active" && "font-medium",
          )}
        >
          {inst.title}
        </p>
        {inst.goal?.next &&
          (inst.state === "pending" ||
            inst.state === "active" ||
            inst.state === "watching") && (
            <p className="tnum truncate font-mono text-[10px] text-gold/80">
              today: {inst.goal.next.title} · {inst.goal.title}
            </p>
          )}
        {note && (
          <p className="tnum truncate font-mono text-[10px] text-dim">{note}</p>
        )}
      </motion.button>
    </div>
  );
}
