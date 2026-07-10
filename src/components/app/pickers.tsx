"use client";

import { useEffect, useRef } from "react";
import { addDays, format } from "date-fns";
import { cn } from "@/lib/cn";
import { buzz } from "@/lib/haptics";
import { fmtDate, fmtMin } from "@/lib/time";

/** chip-based pickers — no dropdowns anywhere in this app */

export function ChipRow<T extends string | number>({
  options,
  value,
  onChange,
  label,
  render,
  className,
}: {
  options: T[];
  value: T;
  onChange: (v: T) => void;
  label?: string;
  render?: (v: T) => string;
  className?: string;
}) {
  return (
    <div className={className}>
      {label && (
        <p className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-dim">
          {label}
        </p>
      )}
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <button
            key={String(o)}
            type="button"
            onClick={() => {
              buzz(6);
              onChange(o);
            }}
            className={cn(
              "rounded-full border px-3.5 py-1.5 font-mono text-xs transition-all active:scale-95",
              o === value
                ? "border-gold bg-gold/15 text-gold"
                : "border-bone/12 text-dim",
            )}
          >
            {render ? render(o) : String(o)}
          </button>
        ))}
      </div>
    </div>
  );
}

export function TimeScroller({
  value,
  onChange,
  fromMin = 4 * 60 + 30,
  toMin = 23 * 60,
  step = 30,
  label,
}: {
  value: number;
  onChange: (v: number) => void;
  fromMin?: number;
  toMin?: number;
  step?: number;
  label?: string;
}) {
  const options: number[] = [];
  for (let m = fromMin; m <= toMin; m += step) options.push(m);
  const ref = useRef<HTMLDivElement>(null);

  // bring the selected chip into view on mount
  useEffect(() => {
    const el = ref.current?.querySelector<HTMLElement>('[data-on="true"]');
    el?.scrollIntoView({ inline: "center", block: "nearest" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div>
      {label && (
        <p className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-dim">
          {label}
        </p>
      )}
      <div
        ref={ref}
        className="-mx-1 flex snap-x gap-1.5 overflow-x-auto px-1 pb-1"
        style={{ scrollbarWidth: "none" }}
      >
        {options.map((m) => (
          <button
            key={m}
            type="button"
            data-on={m === value}
            onClick={() => {
              buzz(6);
              onChange(m);
            }}
            className={cn(
              "tnum shrink-0 snap-center rounded-full border px-3.5 py-1.5 font-mono text-xs transition-all active:scale-95",
              m === value
                ? "border-gold bg-gold/15 text-gold"
                : "border-bone/12 text-dim",
            )}
          >
            {fmtMin(m)}
          </button>
        ))}
      </div>
    </div>
  );
}

export function DateScroller({
  value,
  onChange,
  from,
  days = 60,
  label,
  allowNone = true,
}: {
  value: string | null; // yyyy-MM-dd
  onChange: (v: string | null) => void;
  from: Date;
  days?: number;
  label?: string;
  allowNone?: boolean;
}) {
  const quick: { label: string; v: string | null }[] = [
    ...(allowNone ? [{ label: "none", v: null }] : []),
    { label: "+1w", v: fmtDate(addDays(from, 7)) },
    { label: "+2w", v: fmtDate(addDays(from, 14)) },
    { label: "+1m", v: fmtDate(addDays(from, 30)) },
  ];
  const options = Array.from({ length: days }, (_, i) => addDays(from, i + 1));
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current?.querySelector<HTMLElement>('[data-on="true"]');
    el?.scrollIntoView({ inline: "center", block: "nearest" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div>
      {label && (
        <p className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-dim">
          {label}
        </p>
      )}
      <div className="mb-1.5 flex gap-1.5">
        {quick.map((q) => (
          <button
            key={q.label}
            type="button"
            onClick={() => {
              buzz(6);
              onChange(q.v);
            }}
            className={cn(
              "rounded-full border px-3 py-1 font-mono text-[11px] transition-all active:scale-95",
              q.v === value
                ? "border-gold bg-gold/15 text-gold"
                : "border-bone/12 text-dim",
            )}
          >
            {q.label}
          </button>
        ))}
      </div>
      <div
        ref={ref}
        className="-mx-1 flex snap-x gap-1.5 overflow-x-auto px-1 pb-1"
        style={{ scrollbarWidth: "none" }}
      >
        {options.map((d) => {
          const v = fmtDate(d);
          return (
            <button
              key={v}
              type="button"
              data-on={v === value}
              onClick={() => {
                buzz(6);
                onChange(v);
              }}
              className={cn(
                "tnum shrink-0 snap-center rounded-full border px-3 py-1.5 font-mono text-[11px] transition-all active:scale-95",
                v === value
                  ? "border-gold bg-gold/15 text-gold"
                  : "border-bone/12 text-dim",
              )}
            >
              {format(d, "EEE d")}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const WD = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

export function DayDots({
  days,
  onToggle,
  label,
}: {
  days: number[];
  onToggle: (d: number) => void;
  label?: string;
}) {
  return (
    <div>
      {label && (
        <p className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-dim">
          {label}
        </p>
      )}
      <div className="flex gap-1.5">
        {WD.map((l, d) => {
          const on = days.includes(d);
          return (
            <button
              key={d}
              type="button"
              onClick={() => {
                buzz(6);
                onToggle(d);
              }}
              className={cn(
                "flex h-10 flex-1 items-center justify-center rounded-xl border font-mono text-[11px] transition-all active:scale-95",
                on
                  ? "border-gold bg-gold/15 font-bold text-gold"
                  : "border-bone/10 text-dim",
              )}
            >
              {l}
            </button>
          );
        })}
      </div>
    </div>
  );
}
