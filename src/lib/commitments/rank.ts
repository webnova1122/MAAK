import type { DayRecord } from "../types";
import type { Debt, Pledge, RankInfo } from "./types";

/**
 * Discipline rank — the long game you can lose.
 * Computed, never granted: trailing-28-day keep-rate, docked while you
 * carry unresolved debts or unsettled pledges.
 */

const RANKS = [
  { name: "Drifting", ar: "تائه", floor: 0 },
  { name: "Holding", ar: "ممسك", floor: 0.5 },
  { name: "Steady", ar: "ثابت", floor: 0.65 },
  { name: "Committed", ar: "ملتزم", floor: 0.78 },
  { name: "Iron", ar: "صلب", floor: 0.9 },
] as const;

export function computeRank(
  records: DayRecord[],
  debts: Debt[],
  pledges: Pledge[],
): RankInfo {
  const last28 = records.slice(-28);
  const sessions = last28.flatMap((r) => r.sessions.filter((s) => s.planned));
  const prayersKept = last28.reduce((a, r) => a + r.prayersDone, 0);
  const prayersPlanned = last28.length * 5;
  const kept = sessions.filter((s) => s.completed).length + prayersKept;
  const total = sessions.length + prayersPlanned;
  const keepRate28 = total ? kept / total : 0;

  const openDebts = debts.filter((d) => d.status === "owed").length;
  const openPledges = pledges.filter((p) => p.status === "owed").length;

  // carrying what you owe holds you down
  const effective = Math.max(
    0,
    keepRate28 - openDebts * 0.04 - openPledges * 0.04,
  );

  let level = 0;
  for (let i = RANKS.length - 1; i >= 0; i--) {
    if (effective >= RANKS[i].floor) {
      level = i;
      break;
    }
  }

  const nextFloor = level < RANKS.length - 1 ? RANKS[level + 1].floor : 1;
  const span = nextFloor - RANKS[level].floor;
  const progress =
    level === RANKS.length - 1
      ? 1
      : Math.min(1, Math.max(0, (effective - RANKS[level].floor) / span));

  const gaps: string[] = [];
  if (openDebts) gaps.push(`clear ${openDebts} debt${openDebts > 1 ? "s" : ""}`);
  if (openPledges) gaps.push(`settle ${openPledges} pledge${openPledges > 1 ? "s" : ""}`);
  if (level < RANKS.length - 1) {
    const pts = Math.ceil((nextFloor - effective) * 100);
    gaps.push(`+${pts} keep-rate to ${RANKS[level + 1].name}`);
  }

  return {
    level,
    name: RANKS[level].name,
    ar: RANKS[level].ar,
    progress,
    keepRate28,
    openDebts,
    openPledges,
    next: gaps.join(" · ") || "hold the line",
  };
}
