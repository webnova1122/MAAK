"use client";

import { useState } from "react";
import { format } from "date-fns";
import { motion } from "framer-motion";
import { Plus } from "lucide-react";
import { cn } from "@/lib/cn";
import {
  Button,
  Card,
  Chip,
  Divider,
  Progress,
  SectionLabel,
  Stat,
} from "@/components/ui/kit";
import { ComposerSheet } from "@/components/commit/ComposerSheet";
import { GoalComposerSheet } from "@/components/goals/GoalComposerSheet";
import { GoalCard } from "@/components/goals/GoalCard";
import { GoalSheet } from "@/components/goals/GoalSheet";
import { buzz } from "@/lib/haptics";
import { useApp } from "@/lib/store";
import { useDay } from "@/lib/useDay";
import { fmtMin } from "@/lib/time";
import type { Commitment, VerifyMethod } from "@/lib/commitments/types";
import type { DayRecord } from "@/lib/types";

const WD = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

const VERIFY_WORD: Record<VerifyMethod, string> = {
  motion: "wrist+location",
  geofence: "location",
  stillness: "stillness",
  bot: "bot",
  manual: "your tap",
};

function dayLabels(days: number[]): string {
  return days.map((d) => WD[d]).join("·");
}

/** consecutive trailing days where every planned session landed and all 5 prayers held */
function cleanDaysFrom(records: DayRecord[]): number {
  let n = 0;
  for (let i = records.length - 1; i >= 0; i--) {
    const r = records[i];
    const clean =
      r.sessions.filter((s) => s.planned).every((s) => s.completed) &&
      r.prayersDone === 5;
    if (!clean) break;
    n++;
  }
  return n;
}

const inputCls =
  "w-full rounded-xl border border-bone/12 bg-ink px-3 py-2.5 text-sm text-bone outline-none transition-colors placeholder:text-dim-ink focus:border-gold/60";

export default function Goals() {
  const day = useDay();
  const { now, profile, proposals, instances, records, goalProgress, catchups } = day;
  const app = useApp();
  const [composer, setComposer] = useState(false);
  const [editing, setEditing] = useState<Commitment | null>(null);
  const [goalOpen, setGoalOpen] = useState<string | null>(null);

  if (!profile) return null;

  const active = goalProgress.filter((gp) => !gp.goal.achievedAt);
  const achieved = goalProgress.filter((gp) => gp.goal.achievedAt);
  const openGp = goalProgress.find((gp) => gp.goal.id === goalOpen) ?? null;

  const standing = app.commitments.filter(
    (c) => !c.archived && c.days !== undefined,
  );
  const tasks = app.commitments.filter((c) => !c.archived && c.dueDate);
  const clean = cleanDaysFrom(records);
  const keptSar = app.intents
    .filter((i) => i.status === "dropped")
    .reduce((s, i) => s + i.amountSar, 0);

  const goalTitle = (id?: string) =>
    id ? app.goals.find((g) => g.id === id && !g.archivedAt && !g.achievedAt)?.title : undefined;

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight">
          Goals.
        </h1>
        <p className="mt-1 font-mono text-xs text-dim">
          outcomes with deadlines — the day serves them
        </p>
      </div>

      {/* the goals */}
      {active.length === 0 && achieved.length === 0 ? (
        <Card className="flex flex-col items-center py-8 text-center">
          <p className="font-display text-xl font-bold tracking-tight">
            no goals yet.
          </p>
          <p className="mt-1 font-mono text-xs text-dim">
            a deadline changes everything.
          </p>
          <Button
            className="mt-4"
            onClick={() => {
              setEditing(null);
              setComposer(true);
            }}
          >
            Set one — 30 seconds
          </Button>
        </Card>
      ) : (
        <div className="space-y-2.5">
          {active.map((gp) => (
            <GoalCard key={gp.goal.id} gp={gp} onTap={() => setGoalOpen(gp.goal.id)} />
          ))}
          {achieved.length > 0 && (
            <div className="rounded-2xl border border-bone/8 bg-ink-2 px-4 py-3">
              {achieved.map((gp) => (
                <button
                  key={gp.goal.id}
                  onClick={() => setGoalOpen(gp.goal.id)}
                  className="flex w-full items-center gap-2 py-1 text-left"
                >
                  <Chip tone="gold">achieved</Chip>
                  <span className="min-w-0 flex-1 truncate text-sm text-dim">
                    {gp.goal.title}
                  </span>
                  <span className="tnum font-mono text-[10px] text-dim-ink">
                    {gp.goal.achievedAt
                      ? format(new Date(gp.goal.achievedAt), "d MMM")
                      : ""}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* maak noticed — habits it watched him keep */}
      {proposals.length > 0 && (
        <div className="space-y-3">
          <SectionLabel>maak noticed</SectionLabel>
          {proposals.map((p) => (
            <motion.div
              key={p.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card className="border-gold/25">
                <h3 className="truncate font-display text-lg font-bold tracking-tight">
                  {p.title}
                </h3>
                <p className="tnum mt-1 font-mono text-[11px] text-dim">
                  {p.occurrences}/{p.window} · {dayLabels(p.days)} ·{" "}
                  {fmtMin(p.startMin)} · {p.durationMin}m
                </p>
                <p className="mt-1.5 text-sm text-bone">
                  you already do this. recognize it?
                </p>
                <div className="mt-3 flex gap-2">
                  <Button size="sm" onClick={() => app.adoptProposal(p, now)}>
                    Recognize
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => app.dismissProposal(p.id)}
                  >
                    Not mine
                  </Button>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      {/* standing — tap to renegotiate */}
      <div>
        <SectionLabel className="mb-2">standing</SectionLabel>
        {standing.length === 0 ? (
          <Card>
            <p className="font-mono text-xs text-dim">
              nothing standing. the + is waiting.
            </p>
          </Card>
        ) : (
          <Card className="divide-y divide-bone/6 p-0">
            {standing.map((c) => {
              const gt = goalTitle(c.goalId);
              return (
                <motion.button
                  key={c.id}
                  whileTap={{ scale: 0.985 }}
                  onClick={() => {
                    buzz(6);
                    setEditing(c);
                    setComposer(true);
                  }}
                  className="flex w-full items-center gap-3 px-4 py-3.5 text-left"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-[15px] text-bone">
                        {c.title}
                      </span>
                      {c.source === "learned" && <Chip tone="gold">recognized</Chip>}
                    </div>
                    <p className="tnum mt-0.5 truncate font-mono text-[10px] text-dim">
                      {dayLabels(c.days!)}
                      {c.startMin !== undefined && ` · ${fmtMin(c.startMin)}`}
                      {c.durationMin !== undefined && ` · ${c.durationMin}m`}
                      {` · ${VERIFY_WORD[c.verify]}`}
                      {gt && <span className="text-gold"> · → {gt}</span>}
                    </p>
                  </div>
                  {c.stakeSar && (
                    <Chip tone="gold" className="shrink-0">
                      {c.stakeSar} SAR
                    </Chip>
                  )}
                  <span className="font-mono text-[10px] uppercase tracking-wider text-dim-ink">
                    edit
                  </span>
                </motion.button>
              );
            })}
          </Card>
        )}
      </div>

      {/* one-off tasks */}
      <div>
        <SectionLabel className="mb-2">tasks due</SectionLabel>
        <Card className="divide-y divide-bone/6 p-0">
          {tasks.map((c) => {
            const inst = instances.find((i) => i.commitmentId === c.id);
            const kept = inst?.state === "kept";
            return (
              <div key={c.id} className="flex items-center gap-3 px-4 py-3">
                <span className="min-w-0 flex-1 truncate text-sm text-bone">
                  {c.title}
                  {goalTitle(c.goalId) && (
                    <span className="tnum font-mono text-[10px] text-gold">
                      {" "}
                      · → {goalTitle(c.goalId)}
                    </span>
                  )}
                </span>
                <span className="tnum shrink-0 font-mono text-[10px] text-dim">
                  due {c.dueDate}
                </span>
                <Chip tone={kept ? "vital" : "dim"}>{kept ? "kept" : "open"}</Chip>
              </div>
            );
          })}
          <TaskAdd now={now} />
        </Card>
      </div>

      {/* privileges */}
      <div>
        <SectionLabel className="mb-2">privileges · earned, not given</SectionLabel>
        <Card className="p-0">
          {app.privileges.length > 0 && (
            <div className="divide-y divide-bone/6">
              {app.privileges.map((p) => {
                const claimed = !!p.claimedAt;
                const ready = clean >= p.targetCleanDays;
                return (
                  <div
                    key={p.id}
                    className={cn("px-4 py-3", claimed && "opacity-50")}
                  >
                    <div className="flex items-center gap-3">
                      <div className="min-w-0 flex-1">
                        <span className="block truncate text-sm text-bone">
                          {p.title}
                        </span>
                        <p className="tnum mt-0.5 font-mono text-[10px] text-dim">
                          {claimed
                            ? `earned ${format(new Date(p.claimedAt!), "d MMM")}`
                            : `${clean}/${p.targetCleanDays} clean days`}
                        </p>
                      </div>
                      {!claimed && (
                        <Button
                          size="sm"
                          disabled={!ready}
                          onClick={() => app.claimPrivilege(p.id, now)}
                        >
                          Claim
                        </Button>
                      )}
                    </div>
                    {!claimed && (
                      <Progress
                        value={clean}
                        max={p.targetCleanDays}
                        tone={ready ? "vital" : "gold"}
                        className="mt-2"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}
          <PrivilegeAdd now={now} />
        </Card>
      </div>

      {/* intents — money that has to survive a night */}
      <div className="pb-16">
        <SectionLabel className="mb-2">cooling off</SectionLabel>
        <Card className="space-y-4">
          <Stat
            label="kept"
            value={
              <>
                {keptSar.toLocaleString()}{" "}
                <span className="text-xs text-dim">SAR</span>
              </>
            }
            sub="wants that didn't survive"
          />

          {app.intents.length > 0 && (
            <>
              <Divider />
              <div className="space-y-3">
                {app.intents.map((i) => {
                  const open = i.status === "open" || i.status === "deferred";
                  return (
                    <div key={i.id}>
                      <div className="flex items-center gap-3">
                        <span className="min-w-0 flex-1 truncate text-sm text-bone">
                          {i.label}
                        </span>
                        <span className="tnum shrink-0 font-mono text-xs text-gold">
                          {i.amountSar.toLocaleString()} SAR
                        </span>
                        <Chip
                          tone={
                            open ? "gold" : i.status === "dropped" ? "vital" : "dim"
                          }
                        >
                          {open
                            ? "cooling"
                            : i.status === "dropped"
                              ? "didn't survive"
                              : "bought"}
                        </Chip>
                      </div>
                      {open && (
                        <div className="mt-2 grid grid-cols-3 gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => app.reviewIntent(i.id, "deferred", now)}
                          >
                            Tomorrow
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => app.reviewIntent(i.id, "dropped", now)}
                          >
                            Drop it
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => app.reviewIntent(i.id, "done", now)}
                          >
                            Bought it
                          </Button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}

          <Divider />
          <IntentAdd now={now} />
        </Card>
      </div>

      {/* the + — a goal or a block, from anywhere on this screen */}
      <motion.button
        whileTap={{ scale: 0.88 }}
        onClick={() => {
          buzz(10);
          setEditing(null);
          setComposer(true);
        }}
        className="fixed bottom-24 right-5 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-gold text-ink shadow-2xl shadow-gold/20 md:bottom-10"
        aria-label="new goal or block"
      >
        <Plus size={24} strokeWidth={2.6} />
      </motion.button>

      {editing ? (
        <ComposerSheet
          open={composer}
          onClose={() => setComposer(false)}
          now={now}
          editing={editing}
        />
      ) : (
        <GoalComposerSheet
          open={composer}
          onClose={() => setComposer(false)}
          now={now}
        />
      )}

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

function TaskAdd({ now }: { now: Date }) {
  const app = useApp();
  const [task, setTask] = useState("");
  return (
    <div className="flex gap-2 px-4 py-3">
      <input
        value={task}
        onChange={(e) => setTask(e.target.value)}
        placeholder="one-off — unfinished follows you tomorrow"
        className={inputCls}
      />
      <Button
        variant="outline"
        disabled={!task.trim()}
        onClick={() => {
          void app.addTask(task.trim(), now);
          setTask("");
        }}
      >
        Due today
      </Button>
    </div>
  );
}

function PrivilegeAdd({ now }: { now: Date }) {
  const app = useApp();
  const [title, setTitle] = useState("");
  const [target, setTarget] = useState("");
  const t = Number(target);
  const valid = title.trim().length > 0 && Number.isFinite(t) && t > 0;

  return (
    <div className="flex items-center gap-2 px-4 py-3">
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="the reward"
        className={inputCls}
      />
      <input
        value={target}
        onChange={(e) => setTarget(e.target.value.replace(/\D/g, ""))}
        inputMode="numeric"
        placeholder="days"
        className={cn(inputCls, "tnum w-20 shrink-0 font-mono text-xs")}
      />
      <Button
        size="sm"
        variant="ghost"
        disabled={!valid}
        onClick={() => {
          void app.addPrivilege(title.trim(), Math.round(t), now);
          setTitle("");
          setTarget("");
        }}
      >
        add
      </Button>
    </div>
  );
}

function IntentAdd({ now }: { now: Date }) {
  const app = useApp();
  const [label, setLabel] = useState("");
  const [amount, setAmount] = useState("");
  const sar = Number(amount);
  const valid = label.trim().length > 0 && Number.isFinite(sar) && sar > 0;

  return (
    <div className="flex items-center gap-2">
      <input
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        placeholder="what you want to buy"
        className={inputCls}
      />
      <input
        value={amount}
        onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))}
        inputMode="numeric"
        placeholder="SAR"
        className={cn(inputCls, "tnum w-24 shrink-0 font-mono text-xs")}
      />
      <Button
        size="sm"
        variant="outline"
        disabled={!valid}
        onClick={() => {
          void app.addIntent(label.trim(), Math.round(sar), now);
          setLabel("");
          setAmount("");
        }}
      >
        log
      </Button>
    </div>
  );
}
