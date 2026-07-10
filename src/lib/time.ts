/**
 * Time utilities + the simulation clock.
 *
 * The app runs on real time. Until real data sources are connected there is
 * a simulated day behind it, so a small scrubber lets you move through the
 * day and watch maak react. The offset is the ONLY simulated thing about
 * time — everything else derives from now().
 */
"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { format } from "date-fns";
import { useEffect, useState } from "react";

export const DAY_MIN = 24 * 60;

export function fmtDate(d: Date): string {
  return format(d, "yyyy-MM-dd");
}

export function minOfDay(d: Date): number {
  return d.getHours() * 60 + d.getMinutes();
}

/** "05:32" -> minutes, minutes -> "5:32 AM" style label */
export function fmtMin(min: number): string {
  const m = ((min % DAY_MIN) + DAY_MIN) % DAY_MIN;
  const h24 = Math.floor(m / 60);
  const mm = (m % 60).toString().padStart(2, "0");
  const am = h24 < 12;
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h}:${mm} ${am ? "AM" : "PM"}`;
}

export function fmtMinShort(min: number): string {
  const m = ((min % DAY_MIN) + DAY_MIN) % DAY_MIN;
  const h24 = Math.floor(m / 60);
  const mm = (m % 60).toString().padStart(2, "0");
  return `${h24.toString().padStart(2, "0")}:${mm}`;
}

/**
 * A lights-out time after midnight (12:00–12:30 AM stored as 0–30) means
 * "later than any waking minute today" — normalize past 24h for comparisons.
 */
export function sleepMinFor(sleepMin: number): number {
  return sleepMin < 12 * 60 ? sleepMin + 24 * 60 : sleepMin;
}

export function fmtDuration(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m.toString().padStart(2, "0")}m`;
}

// ---------------- simulation clock ----------------

interface SimState {
  /** ms added to real time */
  offsetMs: number;
  setOffset: (ms: number) => void;
  /** jump so that sim time lands on `min` minutes-of-day today */
  jumpToMin: (min: number) => void;
  reset: () => void;
}

export const useSimStore = create<SimState>()(
  persist(
    (set) => ({
      offsetMs: 0,
      setOffset: (ms) => set({ offsetMs: ms }),
      jumpToMin: (min) =>
        set(() => {
          const real = new Date();
          const target = new Date(real);
          target.setHours(Math.floor(min / 60), min % 60, 0, 0);
          return { offsetMs: target.getTime() - real.getTime() };
        }),
      reset: () => set({ offsetMs: 0 }),
    }),
    { name: "maak-sim" },
  ),
);

export function simNow(offsetMs: number): Date {
  return new Date(Date.now() + offsetMs);
}

/**
 * Reactive current sim time. Re-renders every `tickMs` so "now" moves on its
 * own, plus instantly when the scrubber moves.
 */
export function useNow(tickMs = 30_000): Date {
  const offsetMs = useSimStore((s) => s.offsetMs);
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), tickMs);
    return () => clearInterval(id);
  }, [tickMs]);
  return simNow(offsetMs);
}

/** true once mounted on the client — gates anything sim-clock dependent from SSR mismatch */
export function useMounted(): boolean {
  const [m, setM] = useState(false);
  useEffect(() => setM(true), []);
  return m;
}
