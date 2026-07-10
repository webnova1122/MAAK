"use client";

import { Bot } from "lucide-react";
import { cn } from "@/lib/cn";
import { Card, Chip, SectionLabel } from "@/components/ui/kit";
import { fmtMin } from "@/lib/time";
import type { BotPhase, CalendarEvent, MeetingBotState } from "@/lib/types";

/**
 * The meeting-bot lane. Same tech Otter/Fireflies run on (Recall-style
 * APIs) — the bot joins, listens, writes the notes, and its silence is
 * evidence too.
 */

const PHASES: { key: BotPhase; label: string }[] = [
  { key: "scheduled", label: "scheduled" },
  { key: "joining", label: "bot joins" },
  { key: "listening", label: "listening" },
  { key: "ended", label: "ended" },
  { key: "notes_ready", label: "notes" },
];

const ORDER: Record<string, number> = {
  scheduled: 0,
  joining: 1,
  listening: 2,
  no_audio: 2,
  ended: 3,
  notes_ready: 4,
};

export function MeetingBotCard({
  event,
  state,
}: {
  event: CalendarEvent;
  state: MeetingBotState;
}) {
  const idx = ORDER[state.phase];
  const failed = state.phase === "no_audio";

  return (
    <Card>
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <Bot size={16} className={failed ? "text-bad-2" : "text-gold"} />
          <span className="truncate text-sm font-medium">{event.title}</span>
        </div>
        <span className="tnum shrink-0 font-mono text-xs text-dim">
          {fmtMin(event.startMin)}
        </span>
      </div>

      {/* phase timeline */}
      <div className="mt-4 flex items-center">
        {PHASES.map((p, i) => {
          const reached = idx >= i;
          const isCurrent = idx === i;
          return (
            <div key={p.key} className="flex flex-1 items-center last:flex-none">
              <div className="flex flex-col items-center">
                <span
                  className={cn(
                    "h-2 w-2 rounded-full",
                    failed && i >= 2
                      ? "bg-bad-2/40"
                      : reached
                        ? "bg-gold"
                        : "bg-bone/12",
                    isCurrent && !failed && "animate-breathe",
                  )}
                />
                <span
                  className={cn(
                    "mt-1.5 font-mono text-[8.5px] uppercase tracking-wide",
                    reached && !failed ? "text-bone" : "text-dim-ink",
                  )}
                >
                  {failed && i === 2 ? "no audio" : p.label}
                </span>
              </div>
              {i < PHASES.length - 1 && (
                <div
                  className={cn(
                    "mx-1 mb-4 h-px flex-1",
                    idx > i && !failed ? "bg-gold/60" : "bg-bone/10",
                  )}
                />
              )}
            </div>
          );
        })}
      </div>

      {state.notes && (
        <div className="mt-4 rounded-xl bg-bone/4 p-3.5">
          <SectionLabel>auto-notes</SectionLabel>
          <ul className="mt-2 space-y-1.5">
            {state.notes.summary.map((s) => (
              <li key={s} className="flex gap-2 text-xs leading-relaxed text-bone">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-dim" />
                {s}
              </li>
            ))}
          </ul>
          <div className="mt-3 space-y-1.5 border-l-2 border-gold/50 pl-3">
            {state.notes.actions.map((a) => (
              <p key={a} className="text-xs font-medium text-gold">
                → {a}
              </p>
            ))}
          </div>
        </div>
      )}

      <div className="mt-3 flex items-center gap-2">
        {state.attended === "confirmed" && (
          <Chip tone="vital">attendance confirmed — bot audio</Chip>
        )}
        {state.attended === "absent" && (
          <Chip tone="bad">absence inferred — bot + wrist</Chip>
        )}
        <span className="ml-auto font-mono text-[9px] uppercase tracking-wider text-dim-ink">
          recall-style bot · the otter/fireflies tech
        </span>
      </div>
    </Card>
  );
}
