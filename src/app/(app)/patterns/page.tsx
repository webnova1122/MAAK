"use client";

import { Fragment } from "react";
import { TrendingDown, TrendingUp } from "lucide-react";
import { cn } from "@/lib/cn";
import {
  Card,
  Chip,
  SectionLabel,
  Stat,
  Toggle,
} from "@/components/ui/kit";
import { HapticGlyph } from "@/components/HapticGlyph";
import { useDay } from "@/lib/useDay";
import { useApp } from "@/lib/store";
import type { DayRecord, PatternInsight } from "@/lib/types";

const WD = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

export default function Patterns() {
  const { patterns, week, records } = useDay();
  const risks = patterns.filter((p) => p.polarity === "risk");
  const strengths = patterns.filter((p) => p.polarity === "strength");
  const delta = week.adherence - week.adherencePrev;

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight">
          How you fail.
        </h1>
        <p className="mt-1 text-sm text-dim">
          eight weeks. every line has numbers.
        </p>
      </div>

      {/* week stats */}
      <Card className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-4">
        <Stat
          label="plan kept"
          value={
            <span className="flex items-baseline gap-1.5">
              {Math.round(week.adherence * 100)}%
              <span
                className={cn(
                  "flex items-center gap-0.5 text-xs",
                  delta >= 0 ? "text-vital-2" : "text-bad-2",
                )}
              >
                {delta >= 0 ? (
                  <TrendingUp size={12} />
                ) : (
                  <TrendingDown size={12} />
                )}
                {Math.abs(Math.round(delta * 100))}
              </span>
            </span>
          }
          sub={`${week.keptSessions} of ${week.plannedSessions} sessions`}
        />
        <Stat
          label="avg sleep"
          value={`${week.avgSleep.toFixed(1)}h`}
          sub={
            week.shortNights > 0
              ? `${week.shortNights} short night${week.shortNights > 1 ? "s" : ""}`
              : "no short nights"
          }
        />
        <Stat
          label="prayers"
          value={`${week.prayersKept}/${week.prayersPlanned}`}
          sub="this week"
        />
        <Stat
          label="patterns"
          value={patterns.length}
          sub={`${risks.length} working against you`}
        />
      </Card>

      {/* last 14 days — the rhythm, visible */}
      <div>
        <SectionLabel className="mb-2">last 14 days</SectionLabel>
        <Card>
          <FortnightStrip records={records.slice(-14)} />
          <p className="mt-3 font-mono text-[10px] text-dim-ink">
            sleep bars · session dots
          </p>
        </Card>
      </div>

      {/* the failure patterns */}
      <div className="space-y-3">
        <SectionLabel>working against you</SectionLabel>
        {risks.map((p) => (
          <PatternCard key={p.id} p={p} />
        ))}
      </div>

      {/* strengths — the paper panel */}
      {strengths.length > 0 && (
        <div className="space-y-3">
          <SectionLabel>working for you</SectionLabel>
          {strengths.map((p) => (
            <div key={p.id} className="bone-panel rounded-2xl p-5">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-display text-xl font-bold tracking-tight text-ink">
                  {p.title}
                </h3>
                <Chip tone="bone">{p.confidence}</Chip>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-ink">
                {p.statement}
              </p>
              <div className="tnum mt-3 space-y-1 font-mono text-xs text-dim-ink">
                {p.evidence.map((e) => (
                  <p key={e}>· {e}</p>
                ))}
              </div>
              {p.countermove && (
                <p className="mt-4 border-t border-ink/10 pt-3 text-sm font-medium text-vital">
                  {p.countermove.text}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* heatmap */}
      <div>
        <SectionLabel className="mb-2">
          when your plan survives — 8 weeks, by hour
        </SectionLabel>
        <Card className="overflow-x-auto">
          <Heatmap grid={week.grid} />
        </Card>
      </div>
    </div>
  );
}

function PatternCard({ p }: { p: PatternInsight }) {
  const { countermoves, toggleCountermove } = useApp();
  const armed = countermoves[p.id] ?? true;

  return (
    <Card>
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-display text-xl font-bold tracking-tight">
          {p.title}
        </h3>
        <Chip tone={p.confidence === "high" ? "gold" : "dim"}>
          {p.confidence === "high" ? "high confidence" : "still building"}
        </Chip>
      </div>

      <p className="mt-2 text-[15px] leading-relaxed text-bone">
        {p.statement}
      </p>

      <div className="tnum mt-3 space-y-1 border-l border-bone/10 pl-3 font-mono text-xs text-dim">
        {p.evidence.map((e) => (
          <p key={e}>{e}</p>
        ))}
      </div>

      {p.countermove && (
        <div className="mt-4 rounded-xl bg-bone/4 p-3.5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <SectionLabel className="text-gold">countermove</SectionLabel>
              <p className="mt-1.5 text-sm leading-relaxed text-bone">
                {p.countermove.text}
              </p>
              {p.countermove.watchAction && (
                <p className="mt-2 flex items-center gap-2 font-mono text-[11px] text-dim">
                  <HapticGlyph
                    pattern={
                      p.type === "weekday_collapse" || p.type === "sleep_gate"
                        ? "down"
                        : p.type === "late_pickup_chain" ||
                            p.type === "meeting_overrun"
                          ? "drift"
                          : "begin"
                    }
                    size="sm"
                  />
                  {p.countermove.watchAction} · watch — phase two
                </p>
              )}
            </div>
            <Toggle
              checked={armed}
              onChange={(v) => toggleCountermove(p.id, v)}
              label={`arm countermove for ${p.title}`}
            />
          </div>
        </div>
      )}
    </Card>
  );
}

function FortnightStrip({ records }: { records: DayRecord[] }) {
  return (
    <div className="flex items-end justify-between gap-1">
      {records.map((r) => {
        const short = r.sleepHours < 6;
        const h = Math.min(44, (r.sleepHours / 9) * 44);
        return (
          <div key={r.date} className="flex flex-1 flex-col items-center gap-1.5">
            <div className="flex h-11 w-full items-end justify-center">
              <div
                className={cn(
                  "w-2/3 max-w-[14px] rounded-t-sm",
                  short ? "bg-bad-2/80" : "bg-vital-2/45",
                )}
                style={{ height: h }}
                title={`${r.date} · ${r.sleepHours.toFixed(1)}h`}
              />
            </div>
            <div className="flex gap-0.5">
              {r.sessions
                .filter((s) => s.planned)
                .map((s, i) => (
                  <span
                    key={i}
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      s.completed ? "bg-gold" : "bg-bad-2",
                    )}
                  />
                ))}
            </div>
            <span
              className={cn(
                "font-mono text-[9px]",
                r.weekday === 4 ? "text-bad-2" : "text-dim-ink",
              )}
            >
              {WD[r.weekday]}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function Heatmap({
  grid,
}: {
  grid: { weekday: number; hour: number; rate: number; n: number }[];
}) {
  const hours = Array.from({ length: 18 }, (_, i) => i + 5); // 5:00 → 22:00
  const cell = (wd: number, h: number) =>
    grid.find((g) => g.weekday === wd && g.hour === h);

  return (
    <div className="min-w-[440px]">
      <div className="grid grid-cols-[28px_repeat(18,1fr)] gap-[3px]">
        <span />
        {hours.map((h) => (
          <span
            key={h}
            className="text-center font-mono text-[8px] text-dim-ink"
          >
            {h % 3 === 0 ? h : ""}
          </span>
        ))}
        {WD.map((label, wd) => (
          <Fragment key={wd}>
            <span
              className={cn(
                "self-center font-mono text-[9px]",
                wd === 4 ? "text-bad-2" : "text-dim-ink",
              )}
            >
              {label}
            </span>
            {hours.map((h) => {
              const c = cell(wd, h);
              return (
                <div
                  key={`${wd}-${h}`}
                  title={
                    c
                      ? `${label} ${h}:00 · ${Math.round(c.rate * 100)}% kept (${c.n})`
                      : ""
                  }
                  className={cn(
                    "aspect-square rounded-[3px]",
                    !c && "bg-bone/4",
                    c && c.rate < 0.5 && "bg-bad-2",
                    c && c.rate >= 0.5 && c.rate < 0.8 && "bg-gold/70",
                    c && c.rate >= 0.8 && "bg-vital-2",
                  )}
                  style={c ? { opacity: 0.45 + Math.min(0.55, c.n * 0.08) } : undefined}
                />
              );
            })}
          </Fragment>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-3 font-mono text-[9px] text-dim-ink">
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-[2px] bg-vital-2" /> kept
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-[2px] bg-gold/70" /> shaky
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-[2px] bg-bad-2" /> lost
        </span>
      </div>
    </div>
  );
}
