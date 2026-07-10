"use client";

import { useEffect, useState } from "react";
import { Sheet } from "@/components/app/Sheet";
import { ChipRow, DayDots, TimeScroller } from "@/components/app/pickers";
import { Button, SectionLabel } from "@/components/ui/kit";
import { useApp } from "@/lib/store";
import type { Commitment, VerifyMethod } from "@/lib/commitments/types";

/**
 * The commitment form — declare or renegotiate a block. Every field is a
 * chip, nothing is invented, edits go on the record. Exported standalone so
 * the goal composer can host it behind a mode chip.
 */
export function CommitmentForm({
  onDone,
  now,
  editing,
}: {
  onDone: () => void;
  now: Date;
  editing?: Commitment | null;
}) {
  const app = useApp();
  const [title, setTitle] = useState("");
  const [days, setDays] = useState<number[]>([]);
  const [startMin, setStartMin] = useState(17 * 60);
  const [durationMin, setDurationMin] = useState(60);
  const [verify, setVerify] = useState<VerifyMethod>("motion");
  const [stake, setStake] = useState<number>(0);
  const [goalId, setGoalId] = useState<string>("");

  useEffect(() => {
    setTitle(editing?.title ?? "");
    setDays(editing?.days ?? []);
    setStartMin(editing?.startMin ?? 17 * 60);
    setDurationMin(editing?.durationMin ?? 60);
    setVerify(editing?.verify ?? "motion");
    setStake(editing?.stakeSar ?? 0);
    setGoalId(editing?.goalId ?? "");
  }, [editing]);

  const activeGoals = app.goals.filter((g) => !g.archivedAt && !g.achievedAt);
  const valid = title.trim().length > 0 && days.length > 0;

  const save = () => {
    if (!valid) return;
    if (editing) {
      void app.editCommitment(
        editing.id,
        {
          title: title.trim(),
          days: [...days].sort(),
          startMin,
          durationMin,
          verify,
          stakeSar: stake > 0 ? stake : undefined,
          goalId: goalId || undefined,
        },
        "renegotiated",
        now,
      );
      if ((editing.goalId ?? "") !== goalId) {
        void app.linkCommitment(editing.id, goalId || null, now);
      }
    } else {
      void app.addCommitment(
        {
          title: title.trim(),
          source: "declared",
          days: [...days].sort(),
          startMin,
          durationMin,
          verify,
          stakeSar: stake > 0 ? stake : undefined,
          goalId: goalId || undefined,
          escalate: true,
        },
        now,
      );
    }
    onDone();
  };

  return (
    <div className="space-y-5">
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="what are you committing to"
        className="w-full border-b border-bone/12 bg-transparent pb-3 font-display text-2xl font-bold tracking-tight text-bone outline-none placeholder:text-dim-ink focus:border-gold/60"
      />

      <DayDots
        days={days}
        onToggle={(d) =>
          setDays((ds) => (ds.includes(d) ? ds.filter((x) => x !== d) : [...ds, d]))
        }
        label="days"
      />

      <TimeScroller value={startMin} onChange={setStartMin} label="starts" />

      <ChipRow
        options={[30, 45, 60, 90]}
        value={durationMin}
        onChange={setDurationMin}
        label="length"
        render={(m) => `${m}m`}
      />

      <ChipRow
        options={["motion", "stillness", "manual"] as VerifyMethod[]}
        value={verify}
        onChange={setVerify}
        label="witnessed by"
        render={(v) =>
          v === "motion" ? "wrist + location" : v === "stillness" ? "stillness" : "your tap"
        }
      />

      {activeGoals.length > 0 && (
        <ChipRow
          options={["", ...activeGoals.map((g) => g.id)]}
          value={goalId}
          onChange={setGoalId}
          label="feeds goal"
          render={(id) =>
            id === "" ? "none" : activeGoals.find((g) => g.id === id)?.title ?? id
          }
        />
      )}

      <ChipRow
        options={[0, 25, 50, 100]}
        value={stake}
        onChange={setStake}
        label="stake"
        render={(s) => (s === 0 ? "none" : `${s} SAR`)}
      />

      <Button size="lg" className="w-full" disabled={!valid} onClick={save}>
        {editing ? "Save — it goes on the record" : "Commit"}
      </Button>
    </div>
  );
}

/** thin wrapper kept for the standing-row edit path */
export function ComposerSheet({
  open,
  onClose,
  now,
  editing,
}: {
  open: boolean;
  onClose: () => void;
  now: Date;
  editing?: Commitment | null;
}) {
  return (
    <Sheet open={open} onClose={onClose} tall>
      <SectionLabel className="mb-4">
        {editing ? "renegotiate" : "commit"}
      </SectionLabel>
      <CommitmentForm onDone={onClose} now={now} editing={editing} />
    </Sheet>
  );
}
