/**
 * Data-source adapter interfaces.
 *
 * THE rule of this codebase: UI and engines never know where data comes
 * from. Each source implements one of these interfaces. Today there is one
 * implementation each (Mock*, generating a realistic simulated life). The
 * real ones slot in later without touching a single screen:
 *
 *   CalendarProvider   → Google/Outlook OAuth + Recall.ai-style meeting bot
 *   BiometricsProvider → existing wearables (phase 1), maak watch (phase 2)
 *   SignalsProvider    → phone permissions + watch notification metadata
 *   HistoryProvider    → accumulated real records in Supabase
 */
import type {
  BiometricsDay,
  CalendarEvent,
  DayRecord,
  MeetingBotState,
  Signal,
} from "../types";

export interface ProviderInfo {
  id: string;
  label: string;
  /** false = simulated. Every screen that renders provider data can show this. */
  connected: boolean;
}

export interface CalendarProvider extends ProviderInfo {
  eventsFor(date: string): CalendarEvent[];
  /** meeting-bot lifecycle for an event, as of a moment in the day */
  botState(event: CalendarEvent, date: string, nowMin: number): MeetingBotState;
}

export interface BiometricsProvider extends ProviderInfo {
  dayFor(date: string): BiometricsDay;
}

export interface SignalsProvider extends ProviderInfo {
  /** all signals emitted up to a moment in the day (scrubbing back hides the future) */
  signalsFor(date: string, uptoMin: number): Signal[];
}

export interface HistoryProvider extends ProviderInfo {
  /** most-recent-last day records for the pattern engine */
  records(weeksBack: number, beforeDate: string): DayRecord[];
}

export interface ProviderSet {
  calendar: CalendarProvider;
  biometrics: BiometricsProvider;
  signals: SignalsProvider;
  history: HistoryProvider;
}
