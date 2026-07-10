/**
 * The goal model — what the whole app exists to make possible.
 *
 * A Goal is an outcome with a deadline. maak proposes the path (chapters,
 * surahs, milestones), the user approves it, and from then on the goal is
 * arithmetic: units left ÷ days left = today's dose. The day's witnessed
 * blocks carry the next unit; progress moves the moment the work happens.
 */

export type GoalKind = "exam" | "memorize" | "project" | "custom";

export interface Goal {
  id: string; // uid("goal-")
  title: string; // "Physics"
  kind: GoalKind;
  /** yyyy-MM-dd — pace math needs it; absent = open-ended (never "behind") */
  deadline?: string;
  /** the unit the dose speaks in: "chapter" | "page" | "surah" | "milestone" | "step" */
  unitWord: string;
  /** becomes a Pledge if retired past deadline unfinished */
  stakeSar?: number;
  /** approved catch-up dose — surfaces this many up-next items; expires silently */
  boostUnits?: number;
  boostUntil?: string; // yyyy-MM-dd inclusive
  createdAt: string; // ISO
  archivedAt?: string; // ISO — retired, on the record
  achievedAt?: string; // ISO — hit 100%, on the record
}

export interface PathItem {
  id: string; // uid("pi-")
  goalId: string;
  title: string; // "Ch 7" / "Al-Mulk" / "Auth flow shipped"
  order: number; // 0-based; list order is path order
  units: number; // weight, default 1
  doneAt?: string; // ISO
  doneNote?: string; // "inside Deep work · witnessed" | "your tap"
}
