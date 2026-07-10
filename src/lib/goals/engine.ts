import { addDays, differenceInCalendarDays, format } from "date-fns";
import type { Commitment, CommitmentInstance } from "../commitments/types";
import type { Goal, PathItem } from "./types";
import { fmtDate } from "../time";
import { uid } from "../rng";

/**
 * The pace engine — the arithmetic that makes a goal feel possible.
 * units left ÷ days left = today's dose. Status comes from schedule
 * position (where you SHOULD be by now), not noisy trailing velocity.
 *
 * Deliberately does NOT touch discipline rank — rank is about kept
 * commitments; achievement is its own reward.
 */

export type PaceStatus = "ahead" | "on" | "behind" | "done" | "open";

export interface GoalProgress {
  goal: Goal;
  items: PathItem[];
  totalUnits: number;
  doneUnits: number;
  unitsLeft: number;
  pct: number; // 0..1
  daysLeft: number | null;
  requiredPerDay: number | null;
  actualPerDay: number; // trailing 7d
  deficitUnits: number;
  status: PaceStatus;
  projectedFinish: string | null; // yyyy-MM-dd
  nextItems: PathItem[];
  doseLine: string; // "23d · 9 chapters → 1 every 2.5 days"
  paceLine: string; // "on pace" | "behind · 2 chapters" | …
}

const P = (d: string) => new Date(d + "T12:00:00");

function plural(word: string, n: number): string {
  return n === 1 ? word : `${word}s`;
}

export function progressFor(
  goal: Goal,
  allItems: PathItem[],
  date: string,
): GoalProgress {
  const items = allItems
    .filter((i) => i.goalId === goal.id)
    .sort((a, b) => a.order - b.order);

  const totalUnits = items.reduce((s, i) => s + i.units, 0);
  const doneUnits = items.filter((i) => i.doneAt).reduce((s, i) => s + i.units, 0);
  const unitsLeft = totalUnits - doneUnits;
  const pct = totalUnits > 0 ? doneUnits / totalUnits : 0;

  const daysLeft = goal.deadline
    ? differenceInCalendarDays(P(goal.deadline), P(date))
    : null;
  const requiredPerDay =
    goal.deadline !== undefined ? unitsLeft / Math.max(1, daysLeft ?? 1) : null;

  // trailing velocity, not judged over more days than the goal has lived
  const createdDay = fmtDate(new Date(goal.createdAt));
  const ageDays = Math.max(0, differenceInCalendarDays(P(date), P(createdDay)));
  const doneLast7 = items
    .filter(
      (i) =>
        i.doneAt &&
        differenceInCalendarDays(P(date), P(fmtDate(new Date(i.doneAt)))) < 7,
    )
    .reduce((s, i) => s + i.units, 0);
  const actualPerDay = doneLast7 / Math.min(7, ageDays + 1);

  // schedule position
  let deficitUnits = 0;
  let status: PaceStatus;
  if (totalUnits > 0 && pct >= 1) {
    status = "done";
  } else if (!goal.deadline) {
    status = "open";
  } else {
    const totalDays = Math.max(
      1,
      differenceInCalendarDays(P(goal.deadline), P(createdDay)),
    );
    const elapsed = Math.min(Math.max(ageDays, 0), totalDays);
    const expectedDone = (totalUnits * elapsed) / totalDays;
    deficitUnits = Math.max(0, Math.ceil(expectedDone - doneUnits - 0.25));
    status =
      doneUnits < expectedDone - 0.75
        ? "behind"
        : doneUnits > expectedDone + 0.75
          ? "ahead"
          : "on";
  }

  const projectedFinish =
    actualPerDay > 0 && unitsLeft > 0
      ? fmtDate(addDays(P(date), Math.ceil(unitsLeft / actualPerDay)))
      : null;

  // up-next surfacing: 1, or the approved boost while it lasts
  const boostActive =
    goal.boostUntil !== undefined && date <= goal.boostUntil;
  const nextCount = boostActive ? Math.max(1, goal.boostUnits ?? 1) : 1;
  const nextItems = items.filter((i) => !i.doneAt).slice(0, nextCount);

  // terse strings
  let doseLine: string;
  if (totalUnits === 0) {
    doseLine = "no path yet";
  } else if (goal.deadline && daysLeft !== null) {
    const rpd = requiredPerDay ?? 0;
    const dose =
      daysLeft <= 0
        ? `all ${unitsLeft}, today`
        : rpd >= 0.95
          ? `${Math.round(rpd * 2) / 2} a day`
          : `1 every ${Math.round((1 / Math.max(rpd, 0.01)) * 10) / 10} days`;
    doseLine = `${daysLeft}d · ${unitsLeft} ${plural(goal.unitWord, unitsLeft)} → ${dose}`;
  } else {
    doseLine = `${unitsLeft} ${plural(goal.unitWord, unitsLeft)} left`;
  }

  let paceLine: string;
  if (status === "done") paceLine = "done";
  else if (status === "open") paceLine = "no deadline · progress only";
  else if (goal.deadline && (daysLeft ?? 0) < 0)
    paceLine = `deadline passed · ${doneUnits}/${totalUnits}`;
  else if (status === "behind")
    paceLine = `behind · ${deficitUnits} ${plural(goal.unitWord, deficitUnits)}`;
  else if (status === "ahead")
    paceLine = projectedFinish
      ? `ahead · finishes ${format(P(projectedFinish), "d MMM")}`
      : "ahead";
  else paceLine = "on pace";

  return {
    goal,
    items,
    totalUnits,
    doneUnits,
    unitsLeft,
    pct,
    daysLeft,
    requiredPerDay,
    actualPerDay,
    deficitUnits,
    status,
    projectedFinish,
    nextItems,
    doseLine,
    paceLine,
  };
}

// ---------------------------------------------------------------- surfacing

export interface MoveTodayItem {
  goal: Goal;
  item: PathItem;
  deltaPct: number;
  behind: boolean;
}

/**
 * The short "move these today" list. A goal whose linked block is still
 * coming today keeps its item INSIDE the block (no double nagging) — unless
 * the goal is behind or boosted, where the extra units surface here.
 */
export function moveToday(
  progress: GoalProgress[],
  instances: CommitmentInstance[],
  cap = 3,
): MoveTodayItem[] {
  const out: MoveTodayItem[] = [];
  for (const gp of progress) {
    if (gp.goal.archivedAt || gp.goal.achievedAt) continue;
    if (gp.nextItems.length === 0) continue;
    const blockCarries = instances.some(
      (i) =>
        i.goalId === gp.goal.id &&
        (i.state === "pending" || i.state === "active" || i.state === "watching"),
    );
    const items =
      blockCarries && gp.status !== "behind" && gp.nextItems.length <= 1
        ? []
        : blockCarries
          ? gp.nextItems.slice(1)
          : gp.nextItems;
    for (const item of items) {
      out.push({
        goal: gp.goal,
        item,
        deltaPct: gp.totalUnits > 0 ? item.units / gp.totalUnits : 0,
        behind: gp.status === "behind",
      });
    }
  }
  const deficit = new Map(progress.map((g) => [g.goal.id, g.deficitUnits]));
  out.sort((a, b) => {
    if (a.behind !== b.behind) return a.behind ? -1 : 1;
    const d = (deficit.get(b.goal.id) ?? 0) - (deficit.get(a.goal.id) ?? 0);
    if (d !== 0) return d;
    const da = a.goal.deadline ?? "9999";
    const db = b.goal.deadline ?? "9999";
    if (da !== db) return da < db ? -1 : 1;
    return a.goal.createdAt < b.goal.createdAt ? -1 : 1;
  });
  return out.slice(0, cap);
}

// ---------------------------------------------------------------- catch-ups

export type Catchup =
  | { kind: "dose"; goalId: string; extraPerDay: number; until: string; line: string }
  | { kind: "block"; goalId: string; commitment: Commitment; date: string; line: string };

const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** proposals only — nothing here applies without the user's tap */
export function catchupsFor(
  gp: GoalProgress,
  linkedStanding: Commitment[],
  date: string,
): Catchup[] {
  if (gp.status !== "behind") return [];
  const out: Catchup[] = [];

  // (a) dose boost until end of week (Saudi week ends Saturday)
  const today = P(date);
  const daysToSat = ((6 - today.getDay()) + 7) % 7 || 7;
  const extraPerDay = Math.min(2, 1 + Math.ceil(gp.deficitUnits / daysToSat));
  let until = fmtDate(addDays(today, daysToSat));
  if (gp.goal.deadline && gp.goal.deadline < until) until = gp.goal.deadline;
  out.push({
    kind: "dose",
    goalId: gp.goal.id,
    extraPerDay,
    until,
    line: `${extraPerDay} a day until ${format(P(until), "EEE")}`,
  });

  // (b) an extra occurrence of a linked block, on a day it doesn't run
  const base = linkedStanding.find((c) => c.days && c.startMin !== undefined);
  if (base) {
    for (let d = 1; d <= 7; d++) {
      const day = addDays(today, d);
      if (base.days!.includes(day.getDay())) continue;
      const dueDate = fmtDate(day);
      out.push({
        kind: "block",
        goalId: gp.goal.id,
        date: dueDate,
        commitment: {
          id: uid("declared-"),
          title: base.title,
          source: "declared",
          dueDate,
          startMin: base.startMin,
          durationMin: base.durationMin,
          verify: base.verify,
          goalId: gp.goal.id,
          escalate: false,
          createdAt: new Date().toISOString(),
        },
        line: `${base.title} ×2 · ${WD[day.getDay()]} ${format(day, "d MMM")}`,
      });
      break;
    }
  }

  return out;
}
