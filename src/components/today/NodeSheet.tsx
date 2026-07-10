"use client";

import { Sheet } from "@/components/app/Sheet";
import { Button, Chip, SectionLabel } from "@/components/ui/kit";
import { MeetingBotCard } from "@/components/today/MeetingBots";
import { buzz } from "@/lib/haptics";
import { fmtMin } from "@/lib/time";
import { useApp } from "@/lib/store";
import type { CalendarEvent, MeetingBotState } from "@/lib/types";
import type { DayInstance } from "@/lib/useDay";

/** tap a node → its evidence, its notes, its actions. nothing lives inline. */
export function NodeSheet({
  inst,
  onClose,
  now,
  bots,
  onConfront,
}: {
  inst: DayInstance | null;
  onClose: () => void;
  now: Date;
  bots: { event: CalendarEvent; state: MeetingBotState }[];
  onConfront: (inst: DayInstance) => void;
}) {
  const { markManualKept, advanceItem } = useApp();
  const bot = inst
    ? bots.find((b) => `cal-${b.event.id}@${inst.date}` === inst.id)
    : undefined;
  // advancing the chapter is separate from keeping the block:
  // the block is kept by sensors, the chapter by you.
  const witness =
    inst && inst.state === "active" && inst.verify !== "manual"
      ? `inside ${inst.title} · witnessed`
      : undefined;

  return (
    <Sheet open={Boolean(inst)} onClose={onClose} tall>
      {inst && (
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <SectionLabel>
                {inst.startMin !== undefined
                  ? `${fmtMin(inst.startMin)} – ${fmtMin(inst.endMin!)}`
                  : "due today"}
              </SectionLabel>
              <h2 className="mt-1 font-display text-2xl font-bold tracking-tight">
                {inst.title}
              </h2>
            </div>
            <Chip
              tone={
                inst.state === "kept"
                  ? "vital"
                  : inst.state === "broken"
                    ? "bad"
                    : inst.state === "displaced"
                      ? "gold"
                      : "dim"
              }
            >
              {inst.state}
            </Chip>
          </div>

          {inst.evidence.length > 0 && (
            <div className="tnum space-y-1.5 rounded-xl bg-bone/4 p-3.5 font-mono text-xs text-dim">
              {inst.evidence.map((e) => (
                <p key={e}>{e}</p>
              ))}
              <p className="pt-1 text-[10px] text-dim-ink">
                {inst.verify === "manual" || inst.verify === "bot"
                  ? "solid — confirmed"
                  : "dashed — inferred from sensors"}
              </p>
            </div>
          )}

          {bot && <MeetingBotCard event={bot.event} state={bot.state} />}

          {inst.goal && (
            <div className="rounded-xl border border-gold/25 p-3.5">
              <div className="tnum flex items-baseline justify-between font-mono text-xs">
                <span className="text-gold">{inst.goal.title}</span>
                <span className="text-dim">
                  {Math.round(inst.goal.pct * 100)}%
                  {inst.goal.next ? ` · next: ${inst.goal.next.title}` : ""}
                </span>
              </div>
              {inst.goal.next && (
                <Button
                  size="lg"
                  className="mt-3 w-full"
                  onClick={() => {
                    buzz([40, 60, 40]);
                    void advanceItem(inst.goal!.next!.itemId, witness, now);
                  }}
                >
                  {inst.goal.next.title} — done
                </Button>
              )}
            </div>
          )}

          {inst.verify === "manual" && inst.state !== "kept" && !inst.resolution && (
            <Button
              size="lg"
              className="w-full"
              onClick={() => {
                void markManualKept(inst.id, inst.title, now);
                onClose();
              }}
            >
              Done — on the record
            </Button>
          )}

          {inst.state === "broken" && !inst.resolution && (
            <Button
              size="lg"
              variant="danger"
              className="w-full"
              onClick={() => {
                onClose();
                onConfront(inst);
              }}
            >
              Answer for it
            </Button>
          )}
        </div>
      )}
    </Sheet>
  );
}
