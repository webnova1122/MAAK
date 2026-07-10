import type { Commitment, HabitProposal } from "./types";

/**
 * The habit learner — maak watching, not asking.
 *
 * Scans observed behavior for recurring patterns that aren't commitments
 * yet, and proposes recognizing them. One tap adopts (it becomes a
 * commitment with source "learned"); one tap dismisses. maak never adopts
 * on its own.
 *
 * Today the observations come from the simulated signal history; the real
 * scanner runs the same shape over real signals — same interface, same UI.
 */

const OBSERVED: Omit<HabitProposal, "status">[] = [
  {
    id: "hp-evening-read",
    title: "Evening read",
    days: [0, 1, 2, 3, 4, 5, 6],
    startMin: 21 * 60 + 45,
    durationMin: 20,
    occurrences: 11,
    window: 14,
    verify: "stillness",
  },
  {
    id: "hp-gym",
    title: "Gym",
    days: [0, 2, 4, 6],
    startMin: 17 * 60,
    durationMin: 60,
    occurrences: 9,
    window: 12,
    verify: "motion",
  },
  {
    id: "hp-deep-work",
    title: "Deep work",
    days: [0, 1, 2, 3, 4, 6],
    startMin: 5 * 60 + 50,
    durationMin: 60,
    occurrences: 21,
    window: 24,
    verify: "stillness",
  },
];

export function learnHabits(
  commitments: Commitment[],
  decided: Record<string, "adopted" | "dismissed">,
): HabitProposal[] {
  const covered = (p: Omit<HabitProposal, "status">) =>
    commitments.some(
      (c) =>
        !c.archived &&
        c.startMin !== undefined &&
        Math.abs((c.startMin ?? 0) - p.startMin) <= 45 &&
        (c.days ?? []).some((d) => p.days.includes(d)),
    );

  return OBSERVED.filter((p) => !covered(p)).map((p) => ({
    ...p,
    status: decided[p.id] ?? "proposed",
  }));
}
