"use client";

import { useState } from "react";
import { format } from "date-fns";
import { Check, Plus, X } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/cn";
import { Sheet } from "@/components/app/Sheet";
import { ChipRow, DateScroller } from "@/components/app/pickers";
import { Button, Chip, SectionLabel } from "@/components/ui/kit";
import { buzz } from "@/lib/haptics";
import { useApp } from "@/lib/store";
import type { Catchup, GoalProgress } from "@/lib/goals/engine";
import type { DayInstance } from "@/lib/useDay";
import { fmtMin } from "@/lib/time";

/**
 * The goal sheet — the path, the pace, the levers. Achievement as
 * arithmetic: what's done, what's left, today's dose.
 */

const P = (d: string) => new Date(d + "T12:00:00");

/** the witness note for an item advanced right now */
export function witnessFor(
  instances: DayInstance[],
  goalId: string,
): string | undefined {
  const inst = instances.find(
    (i) => i.goalId === goalId && i.state === "active" && i.verify !== "manual",
  );
  return inst ? `inside ${inst.title} · witnessed` : undefined;
}

export function GoalSheet({
  gp,
  open,
  onClose,
  now,
  instances,
  catchups,
}: {
  gp: GoalProgress | null;
  open: boolean;
  onClose: () => void;
  now: Date;
  instances: DayInstance[];
  catchups: Catchup[];
}) {
  const app = useApp();
  const [editing, setEditing] = useState(false);
  const [addText, setAddText] = useState("");
  const [extending, setExtending] = useState(false);

  if (!gp) return null;
  const { goal } = gp;
  const linked = app.commitments.filter(
    (c) => !c.archived && c.days !== undefined,
  );
  const mine = catchups.filter((c) => c.goalId === goal.id);
  const pastDeadline =
    goal.deadline !== undefined && (gp.daysLeft ?? 0) < 0 && gp.pct < 1;

  const R = 26;
  const C = 2 * Math.PI * R;

  return (
    <Sheet open={open} onClose={onClose} tall>
      <div className="space-y-5">
        {/* header */}
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="truncate font-display text-2xl font-bold tracking-tight">
                {goal.title}
              </h2>
              <Chip tone={gp.status === "behind" ? "bad" : gp.status === "on" ? "dim" : "gold"}>
                {gp.status === "done" ? "achieved" : gp.paceLine.split(" ·")[0]}
              </Chip>
            </div>
            <p className="tnum mt-1 font-mono text-[11px] text-dim">
              {goal.deadline
                ? `${gp.daysLeft}d left · by ${format(P(goal.deadline), "d MMM")}`
                : "no deadline"}
            </p>
          </div>
          {/* progress ring */}
          <div className="relative shrink-0" style={{ width: 64, height: 64 }}>
            <svg width="64" height="64" className="-rotate-90">
              <circle cx="32" cy="32" r={R} fill="none" stroke="var(--color-ink-3)" strokeWidth="5" />
              <circle
                cx="32"
                cy="32"
                r={R}
                fill="none"
                stroke={gp.status === "behind" ? "var(--color-bad-2)" : "var(--color-gold)"}
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={`${C * Math.max(0.01, gp.pct)} ${C}`}
                style={{ transition: "stroke-dasharray 0.7s ease" }}
              />
            </svg>
            <span className="tnum absolute inset-0 flex items-center justify-center font-mono text-sm text-bone">
              {Math.round(gp.pct * 100)}%
            </span>
          </div>
        </div>

        {/* the arithmetic */}
        <div className="tnum space-y-1 rounded-xl bg-bone/4 p-3.5 font-mono text-xs">
          <p className="text-bone">{gp.doseLine}</p>
          <p className={cn(gp.status === "behind" ? "text-bad-2" : "text-dim")}>
            {gp.paceLine}
          </p>
          {gp.projectedFinish && gp.pct < 1 && (
            <p className="border-l border-dashed border-dim/40 pl-2 text-dim-ink">
              finishes ~{format(P(gp.projectedFinish), "d MMM")} at this pace · inferred
            </p>
          )}
        </div>

        {/* catch-ups — approve-only */}
        {mine.length > 0 && (
          <div className="space-y-2">
            <SectionLabel className="text-bad-2">catch up</SectionLabel>
            {mine.map((c, i) => (
              <div
                key={i}
                className="flex items-center gap-3 rounded-xl border border-gold/30 px-3.5 py-2.5"
              >
                <span className="tnum min-w-0 flex-1 truncate font-mono text-xs text-bone">
                  {c.line}
                </span>
                <Button
                  size="sm"
                  onClick={() => {
                    buzz([40, 40, 40]);
                    void app.approveCatchup(c, now);
                  }}
                >
                  Approve
                </Button>
              </div>
            ))}
            <p className="font-mono text-[10px] text-dim-ink">
              only applies because you tapped
            </p>
          </div>
        )}
        {gp.status === "behind" &&
          mine.every((c) => c.kind === "dose") &&
          linked.every((c) => c.goalId !== goal.id) && (
            <p className="font-mono text-[10px] text-dim">
              no block carries this goal — link one below and maak can propose
              extra sessions
            </p>
          )}

        {/* deadline passed */}
        {pastDeadline && !extending && (
          <div className="flex items-center gap-3 rounded-xl border border-bad-2/40 bg-bad/10 px-3.5 py-3">
            <span className="tnum min-w-0 flex-1 font-mono text-xs text-bad-2">
              deadline passed · {gp.doneUnits}/{gp.totalUnits}
            </span>
            <Button size="sm" variant="outline" onClick={() => setExtending(true)}>
              Extend
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={() => {
                void app.retireGoal(goal.id, now);
                onClose();
              }}
            >
              Retire{goal.stakeSar ? ` −${goal.stakeSar} SAR` : ""}
            </Button>
          </div>
        )}
        {extending && (
          <div className="space-y-2">
            <DateScroller
              value={goal.deadline ?? null}
              onChange={(v) => {
                if (v) {
                  void app.editGoal(
                    goal.id,
                    { deadline: v },
                    `deadline → ${format(P(v), "d MMM")}`,
                    now,
                  );
                }
                setExtending(false);
              }}
              from={now}
              label="new deadline"
              allowNone={false}
            />
          </div>
        )}

        {/* the path */}
        <div>
          <div className="mb-1.5 flex items-baseline justify-between">
            <SectionLabel>the path</SectionLabel>
            <button
              onClick={() => setEditing(!editing)}
              className="font-mono text-[10px] uppercase tracking-wider text-dim hover:text-gold"
            >
              {editing ? "done" : "edit"}
            </button>
          </div>
          <div className="space-y-0.5">
            {gp.items.map((it) => {
              const done = Boolean(it.doneAt);
              return (
                <motion.div
                  key={it.id}
                  layout
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-2 py-2",
                    done && "opacity-60",
                  )}
                >
                  <button
                    onClick={() => {
                      if (done) return;
                      buzz([40, 60, 40]);
                      void app.advanceItem(it.id, witnessFor(instances, goal.id), now);
                    }}
                    className={cn(
                      "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                      done
                        ? "border-vital-2 text-vital-2"
                        : "border-bone/20 text-transparent hover:border-gold",
                    )}
                    aria-label={done ? "done" : `mark ${it.title} done`}
                  >
                    <Check size={12} strokeWidth={3} />
                  </button>
                  <div className="min-w-0 flex-1">
                    <span
                      className={cn(
                        "block truncate text-sm",
                        done ? "text-dim line-through decoration-bone/30" : "text-bone",
                      )}
                    >
                      {it.title}
                    </span>
                    {done && (
                      <span className="tnum block truncate font-mono text-[10px] text-dim-ink">
                        {format(new Date(it.doneAt!), "d MMM")} · {it.doneNote}
                      </span>
                    )}
                  </div>
                  {done && !editing && (
                    <button
                      onClick={() => void app.strikeItem(it.id, now)}
                      className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-dim-ink hover:text-bad-2"
                    >
                      undo
                    </button>
                  )}
                  {editing && (
                    <button
                      onClick={() => void app.removePathItem(it.id, now)}
                      className="shrink-0 rounded p-1 text-dim-ink hover:text-bad-2"
                      aria-label="remove"
                    >
                      <X size={13} />
                    </button>
                  )}
                </motion.div>
              );
            })}
            {/* add step */}
            <div className="flex items-center gap-3 px-2 py-1.5">
              <span className="h-6 w-6 shrink-0" />
              <input
                value={addText}
                onChange={(e) => setAddText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && addText.trim()) {
                    void app.addPathItem(goal.id, addText.trim(), now);
                    setAddText("");
                  }
                }}
                placeholder="+ add step"
                className="min-w-0 flex-1 bg-transparent text-sm text-bone outline-none placeholder:text-dim-ink"
              />
              {addText.trim() && (
                <button
                  onClick={() => {
                    void app.addPathItem(goal.id, addText.trim(), now);
                    setAddText("");
                  }}
                  className="shrink-0 rounded p-1 text-gold"
                  aria-label="add step"
                >
                  <Plus size={14} />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* carried by */}
        {linked.length > 0 && (
          <ChipRow
            options={["", ...linked.map((c) => c.id)]}
            value={linked.find((c) => c.goalId === goal.id)?.id ?? ""}
            onChange={(id) => {
              const prev = linked.find((c) => c.goalId === goal.id);
              if (prev && prev.id !== id) void app.linkCommitment(prev.id, null, now);
              if (id) void app.linkCommitment(id, goal.id, now);
            }}
            label="carried by"
            render={(id) => {
              if (id === "") return "no block";
              const c = linked.find((x) => x.id === id);
              return c ? `${c.title} · ${fmtMin(c.startMin!)}` : id;
            }}
          />
        )}

        {!pastDeadline && (
          <Button
            variant="ghost"
            size="sm"
            className="w-full"
            onClick={() => {
              void app.retireGoal(goal.id, now);
              onClose();
            }}
          >
            Retire — it goes on the record
          </Button>
        )}
      </div>
    </Sheet>
  );
}
