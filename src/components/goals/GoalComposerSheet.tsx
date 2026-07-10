"use client";

import { useMemo, useState } from "react";
import { format } from "date-fns";
import { Plus, X } from "lucide-react";
import { Sheet } from "@/components/app/Sheet";
import { ChipRow, DateScroller } from "@/components/app/pickers";
import { CommitmentForm } from "@/components/commit/ComposerSheet";
import { Button, SectionLabel } from "@/components/ui/kit";
import { buzz } from "@/lib/haptics";
import { useApp } from "@/lib/store";
import { proposePath, PATH_CAP } from "@/lib/goals/templates";
import type { GoalKind } from "@/lib/goals/types";
import { fmtMin } from "@/lib/time";

/**
 * The goal composer — outcome in, path proposed, user approves.
 * maak lays out the chapters/pages/milestones; nothing counts until
 * "Commit the goal".
 */

const KIND_WORD: Record<GoalKind, string> = {
  exam: "exam",
  memorize: "memorize",
  project: "ship it",
  custom: "custom",
};

export function GoalComposerSheet({
  open,
  onClose,
  now,
}: {
  open: boolean;
  onClose: () => void;
  now: Date;
}) {
  const [mode, setMode] = useState<"goal" | "block">("goal");

  return (
    <Sheet open={open} onClose={onClose} tall>
      <ChipRow
        options={["goal", "block"] as const}
        value={mode}
        onChange={(m) => setMode(m)}
        render={(m) => (m === "goal" ? "a goal" : "a block")}
        className="mb-5"
      />
      {mode === "block" ? (
        <CommitmentForm onDone={onClose} now={now} />
      ) : (
        <GoalForm onDone={onClose} now={now} />
      )}
    </Sheet>
  );
}

function GoalForm({ onDone, now }: { onDone: () => void; now: Date }) {
  const app = useApp();
  const [kind, setKind] = useState<GoalKind>("exam");
  const [title, setTitle] = useState("");
  const [chapters, setChapters] = useState(10);
  const [memMode, setMemMode] = useState<"surahs" | "pages">("surahs");
  const [pages, setPages] = useState(10);
  const [lines, setLines] = useState("");
  const [useLines, setUseLines] = useState(false);
  const [items, setItems] = useState<{ title: string }[] | null>(null);
  const [addText, setAddText] = useState("");
  const [deadline, setDeadline] = useState<string | null>(null);
  const [linkId, setLinkId] = useState<string>("");
  const [stake, setStake] = useState(0);

  const standing = app.commitments.filter((c) => !c.archived && c.days !== undefined);

  // the proposal — recomputed from inputs until the user touches the list
  const proposal = useMemo(() => {
    const input =
      kind === "exam"
        ? useLines
          ? { topics: lines.split("\n") }
          : { chapters }
        : kind === "memorize"
          ? memMode === "pages"
            ? { mode: "pages" as const, pages }
            : { mode: "surahs" as const, surahs: lines.split("\n") }
          : { lines: lines.split("\n") };
    return proposePath(kind, input);
  }, [kind, chapters, memMode, pages, lines, useLines]);

  const path = items ?? proposal.items.map((i) => ({ title: i.title }));
  const needsLines =
    (kind === "exam" && useLines) ||
    (kind === "memorize" && memMode === "surahs") ||
    kind === "project" ||
    kind === "custom";

  const valid = title.trim().length > 0 && path.length > 0;

  const save = async () => {
    if (!valid) return;
    buzz([40, 60, 40]);
    const goalId = await app.addGoal(
      {
        title: title.trim(),
        kind,
        deadline: deadline ?? undefined,
        unitWord: proposal.unitWord,
        stakeSar: stake > 0 ? stake : undefined,
      },
      path.map((p) => ({ title: p.title, units: 1 })),
      now,
    );
    if (linkId) await app.linkCommitment(linkId, goalId, now);
    onDone();
  };

  return (
    <div className="space-y-5">
      <ChipRow
        options={["exam", "memorize", "project", "custom"] as GoalKind[]}
        value={kind}
        onChange={(k) => {
          setKind(k);
          setItems(null);
          setUseLines(false);
        }}
        render={(k) => KIND_WORD[k]}
      />

      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder={
          kind === "exam"
            ? "Physics"
            : kind === "memorize"
              ? "Juz' 29"
              : kind === "project"
                ? "Deck v3 to Dani"
                : "the outcome"
        }
        className="w-full border-b border-bone/12 bg-transparent pb-3 font-display text-2xl font-bold tracking-tight text-bone outline-none placeholder:text-dim-ink focus:border-gold/60"
      />

      {/* per-kind inputs */}
      {kind === "exam" && !useLines && (
        <div>
          <ChipRow
            options={[6, 8, 10, 12, 15]}
            value={chapters}
            onChange={(n) => {
              setChapters(n);
              setItems(null);
            }}
            label="chapters"
          />
          <button
            onClick={() => setUseLines(true)}
            className="mt-2 font-mono text-[10px] uppercase tracking-wider text-dim hover:text-gold"
          >
            name them instead →
          </button>
        </div>
      )}
      {kind === "memorize" && (
        <ChipRow
          options={["surahs", "pages"] as const}
          value={memMode}
          onChange={(m) => {
            setMemMode(m);
            setItems(null);
          }}
          label="by"
        />
      )}
      {kind === "memorize" && memMode === "pages" && (
        <ChipRow
          options={[5, 10, 20, 30]}
          value={pages}
          onChange={(n) => {
            setPages(n);
            setItems(null);
          }}
          label="pages"
        />
      )}
      {needsLines && (
        <div>
          <SectionLabel className="mb-1.5">
            {kind === "exam"
              ? "topics — one per line"
              : kind === "memorize"
                ? "surahs — one per line"
                : "milestones — one per line, maak paces them"}
          </SectionLabel>
          <textarea
            value={lines}
            onChange={(e) => {
              setLines(e.target.value);
              setItems(null);
            }}
            rows={4}
            placeholder={kind === "memorize" ? "الملك\nالقلم\nالحاقة" : ""}
            className="w-full rounded-xl border border-bone/12 bg-ink px-3.5 py-3 text-sm text-bone outline-none placeholder:text-dim-ink focus:border-gold/60"
          />
        </div>
      )}

      {/* the proposed path — approve or reshape it */}
      {path.length > 0 && (
        <div>
          <div className="mb-1.5 flex items-baseline justify-between">
            <SectionLabel>the path — maak proposes · edit anything</SectionLabel>
            <span className="tnum font-mono text-[10px] text-dim-ink">
              {path.length}
              {path.length >= PATH_CAP ? " · cap — split the goal" : ""}
            </span>
          </div>
          <div className="max-h-44 space-y-1 overflow-y-auto rounded-xl bg-bone/4 p-2">
            {path.map((it, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="tnum w-6 shrink-0 text-right font-mono text-[10px] text-dim-ink">
                  {i + 1}
                </span>
                <input
                  value={it.title}
                  onChange={(e) => {
                    const next = [...path];
                    next[i] = { title: e.target.value };
                    setItems(next);
                  }}
                  className="min-w-0 flex-1 rounded-lg bg-transparent px-2 py-1 text-sm text-bone outline-none focus:bg-ink"
                />
                <button
                  onClick={() => setItems(path.filter((_, j) => j !== i))}
                  className="shrink-0 rounded p-1 text-dim-ink hover:text-bad-2"
                  aria-label="remove"
                >
                  <X size={13} />
                </button>
              </div>
            ))}
            <div className="flex items-center gap-2 pt-1">
              <span className="w-6 shrink-0" />
              <input
                value={addText}
                onChange={(e) => setAddText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && addText.trim()) {
                    setItems([...path, { title: addText.trim() }]);
                    setAddText("");
                  }
                }}
                placeholder="+ add"
                className="min-w-0 flex-1 rounded-lg bg-transparent px-2 py-1 text-sm text-bone outline-none placeholder:text-dim-ink focus:bg-ink"
              />
              {addText.trim() && (
                <button
                  onClick={() => {
                    setItems([...path, { title: addText.trim() }]);
                    setAddText("");
                  }}
                  className="shrink-0 rounded p-1 text-gold"
                  aria-label="add"
                >
                  <Plus size={14} />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <DateScroller value={deadline} onChange={setDeadline} from={now} label="deadline" />

      {standing.length > 0 && (
        <ChipRow
          options={["", ...standing.map((c) => c.id)]}
          value={linkId}
          onChange={setLinkId}
          label="carried by"
          render={(id) => {
            if (id === "") return "later";
            const c = standing.find((x) => x.id === id);
            return c ? `${c.title} · ${fmtMin(c.startMin!)}` : id;
          }}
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
        Commit the goal
        <span className="tnum font-mono text-[10px] opacity-70">
          {path.length} {proposal.unitWord}
          {path.length === 1 ? "" : "s"}
          {deadline
            ? ` · by ${format(new Date(deadline + "T12:00:00"), "d MMM")}`
            : ""}
        </span>
      </Button>
    </div>
  );
}
