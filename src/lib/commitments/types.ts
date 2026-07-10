/**
 * The commitment model — the core of maak after the pivot.
 *
 * maak does not plan your life. Commitments come from three places only:
 *   declared — you said so (once, or as a one-off task)
 *   calendar — you put it there yourself
 *   learned  — maak watched you do it repeatedly and you recognized it
 *   prayer   — standing, auto-verified, same rules as everything else
 *
 * The app's job is to witness (passively), keep the record, and make
 * breaking a commitment cost something.
 */

export type CommitmentSource = "declared" | "calendar" | "learned" | "prayer";

export type VerifyMethod =
  | "motion" // wrist movement signature (gym, walk, ruku/sujood)
  | "geofence" // named place
  | "stillness" // phone untouched + wrist still (deep work)
  | "bot" // meeting bot audio
  | "manual"; // sensors can't see it — you tap, that's the only tap

export interface Commitment {
  id: string;
  title: string;
  source: CommitmentSource;
  /** timed block: weekday list + start; absent for anytime tasks */
  days?: number[]; // 0=Sun … 6=Sat
  startMin?: number;
  durationMin?: number;
  /** one-off task: must happen before this day ends */
  dueDate?: string; // yyyy-MM-dd
  /** this block advances a goal — its next path item surfaces inside */
  goalId?: string;
  verify: VerifyMethod;
  /** stakes — all optional, all yours */
  stakeSar?: number; // pledged away if you accept a break
  partnerFlag?: boolean; // breaking drafts a message to your partner
  escalate?: boolean; // unresolved miss rolls forward bigger
  createdAt: string;
  archived?: boolean;
}

/** one commitment on one day */
export type InstanceState =
  | "pending" // not started, no evidence yet
  | "active" // inside its window now
  | "watching" // window passed recently; maak still looking for evidence
  | "kept" // evidence found (or your tap, for manual)
  | "displaced" // missed its slot for a visible reason — day window still open
  | "broken"; // unexplained miss — confrontation due

export interface CommitmentInstance {
  id: string; // `${commitmentId}@${date}`
  commitmentId: string;
  date: string;
  title: string;
  source: CommitmentSource;
  verify: VerifyMethod;
  startMin?: number;
  endMin?: number;
  dueDate?: string;
  goalId?: string;
  state: InstanceState;
  /** terse evidence notes, mono-rendered */
  evidence: string[];
  /** what displaced it (calendar title) */
  displacedBy?: string;
  /** kept outside its slot */
  keptAtMin?: number;
  stakeSar?: number;
  partnerFlag?: boolean;
  escalate?: boolean;
}

/** what you chose when confronted with an unexplained miss */
export type MissChoice = "excused" | "debt" | "accepted";

export interface MissResolution {
  instanceId: string;
  choice: MissChoice;
  excuse?: string;
  at: string; // ISO
}

export interface Debt {
  id: string;
  createdOn: string; // yyyy-MM-dd
  title: string;
  minutes: number; // escalated size
  escalations: number;
  status: "owed" | "cleared";
  clearedOn?: string;
}

export interface Pledge {
  id: string;
  createdOn: string;
  title: string;
  sar: number;
  status: "owed" | "settled";
  settledOn?: string;
}

export interface PartnerNote {
  id: string;
  createdOn: string;
  text: string;
  status: "pending" | "sent";
}

export interface Privilege {
  id: string;
  title: string;
  targetCleanDays: number;
  claimedAt?: string;
  createdAt: string;
}

/** a habit maak noticed and proposes to recognize */
export interface HabitProposal {
  id: string;
  title: string;
  days: number[];
  startMin: number;
  durationMin: number;
  occurrences: number; // seen n of m
  window: number; // of last m scheduled opportunities
  verify: VerifyMethod;
  status: "proposed" | "adopted" | "dismissed";
}

export type LedgerType =
  | "kept"
  | "broken"
  | "displaced"
  | "excused"
  | "debt"
  | "debt-cleared"
  | "pledge"
  | "pledge-settled"
  | "partner"
  | "edit"
  | "adopt"
  | "task-done"
  | "goal"
  | "advanced"
  | "achieved"
  | "reckoning";

export interface LedgerEntry {
  id: string;
  at: string; // ISO
  type: LedgerType;
  text: string; // terse, past-tense, on the record
}

export interface RankInfo {
  level: number; // 0..4
  name: string;
  ar: string;
  /** 0..1 toward next level */
  progress: number;
  keepRate28: number;
  openDebts: number;
  openPledges: number;
  /** one line: what moves it next */
  next: string;
}
