/**
 * maak domain types.
 *
 * Everything the UI renders flows through these shapes, and every shape is
 * fed by a provider interface (see providers/types.ts). Swapping mock data
 * for a real calendar, a real watch, or real bank consent changes zero code
 * above this layer.
 */

// ---------- confidence ----------
// maak distinguishes what it *knows* from what it *infers*, everywhere.
// Confirmed renders solid; inferred renders dashed. No exceptions.
export type Confidence = "confirmed" | "inferred";

// ---------- profile ----------
export interface Profile {
  name: string;
  /** minutes after midnight, local */
  wakeMin: number;
  sleepMin: number;
  prayersEnabled: boolean;
  /** accountability partner — breaking a flagged commitment drafts them a message */
  partnerName?: string;
  city: "riyadh";
  onboardedAt: string; // ISO
}

// ---------- history session classification (mock/real day records) ----------
export type SessionKind = "study" | "train" | "prayer" | "save" | "custom";

// ---------- intents (the almost-bought-it ledger) ----------
export type IntentStatus = "open" | "deferred" | "dropped" | "done";

export interface Intent {
  id: string;
  label: string;
  amountSar: number;
  status: IntentStatus;
  createdAt: string;
  /** date string yyyy-MM-dd the app should ask again */
  reviewOn: string;
  resolvedAt?: string;
}

// ---------- calendar ----------
export interface CalendarEvent {
  id: string;
  date: string; // yyyy-MM-dd
  title: string;
  startMin: number;
  endMin: number;
  joinUrl?: string;
  kind: "meeting" | "class" | "personal";
}

// ---------- biometrics ----------
export interface BiometricsDay {
  date: string;
  sleepHours: number;
  /** minutes after midnight the sleep started (can exceed 1440 → after midnight) */
  sleepStartMin: number;
  recovery: number; // 0..100
  hrv: number; // ms
  rhr: number; // bpm
}

// ---------- raw signals (what the phone/watch would emit) ----------
export type SignalType =
  | "phone_pickup" // phone unlocked + screen session
  | "notification" // metadata only: app + sender, never content
  | "geofence" // named place enter/exit
  | "motion_pattern" // classified wrist motion (walk, run, ruku/sujood…)
  | "meeting_bot"; // bot lifecycle: joined / audio / ended / notes

export interface Signal {
  id: string;
  date: string;
  atMin: number;
  type: SignalType;
  confidence: Confidence;
  meta: Record<string, string | number>;
}

// ---------- the day plan ----------
export type BlockKind =
  | "prayer"
  | "event"
  | "session" // a goal work session maak scheduled
  | "winddown"
  | "recovery"; // low-recovery replacement (walk, mobility)

export type BlockStatus = "upcoming" | "active" | "done" | "missed" | "moved";

export interface PlanBlock {
  id: string;
  date: string;
  startMin: number;
  endMin: number;
  kind: BlockKind;
  title: string;
  goalId?: string;
  eventId?: string;
  source: "calendar" | "maak" | "prayer-times";
  status: BlockStatus;
  confidence: Confidence;
  /** present when maak moved/rewrote this block during a rebuild */
  movedFrom?: { startMin: number; endMin: number; title?: string };
  note?: string;
}

// ---------- maak acting on your behalf ----------
export interface ActionEntry {
  id: string;
  date: string;
  atMin: number;
  action: string; // "Moved Train 17:00 → walk 17:30"
  reason: string; // "Recovery 34%. Slept 5h32m."
  kind: "rebuild" | "resolution" | "log" | "countermove";
}

// ---------- nudges (what the watch would do) ----------
export type HapticPattern = "begin" | "drift" | "save" | "logged" | "down";

export interface NudgeEvent {
  id: string;
  date: string;
  atMin: number;
  pattern: HapticPattern;
  title: string;
  reason: string;
  outcome?: "acted" | "ignored";
}

// ---------- history for the pattern engine ----------
export interface DayRecord {
  date: string;
  weekday: number; // 0 = Sunday … 6 = Saturday
  sleepHours: number;
  recovery: number;
  /** minutes-after-midnight of evening pickups >= 15 min screen time */
  latePickups: number[];
  sessions: {
    goalKind: SessionKind;
    planned: boolean;
    completed: boolean;
    startMin: number;
    lateByMin: number;
  }[];
  prayersDone: number; // of 5
  meetings: { overrunMin: number; nextBlockMissed: boolean }[];
}

// ---------- pattern engine output ----------
export type PatternType =
  | "weekday_collapse"
  | "sleep_gate"
  | "late_pickup_chain"
  | "meeting_overrun"
  | "strong_window";

export interface PatternInsight {
  id: string;
  type: PatternType;
  polarity: "risk" | "strength";
  title: string;
  /** the blunt one-liner, with real numbers substituted in */
  statement: string;
  evidence: string[];
  confidence: "high" | "building";
  countermove?: {
    text: string;
    /** what the watch does, in haptic terms */
    watchAction?: string;
  };
}

// ---------- meeting bot timeline ----------
export type BotPhase =
  | "scheduled"
  | "joining"
  | "listening"
  | "ended"
  | "notes_ready"
  | "no_audio"; // bot joined, heard nothing → absence evidence

export interface MeetingBotState {
  eventId: string;
  phase: BotPhase;
  attended: Confidence | "absent" | "unknown";
  notes?: { summary: string[]; actions: string[] };
}
