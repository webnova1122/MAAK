/**
 * Provider factory.
 *
 * The single place where "which implementation" is decided. When a real
 * source ships, it registers here behind the same interface and every
 * screen in the app starts rendering real life instead of the simulation —
 * with no other change.
 *
 *   calendar:   MockCalendarProvider  →  GoogleCalendarProvider (OAuth)
 *   biometrics: MockBiometricsProvider →  HealthKit / Google Fit (phase 1),
 *                                          maak watch firmware (phase 2)
 *   signals:    MockSignalsProvider   →  phone permissions + watch metadata
 *   history:    MockHistoryProvider   →  SupabaseHistoryProvider
 */
import type { ProviderSet } from "./types";
import { mockCalendar } from "./mock/calendar";
import { mockBiometrics } from "./mock/biometrics";
import { mockSignals } from "./mock/signals";
import { mockHistory } from "./mock/history";

export function getProviders(): ProviderSet {
  return {
    calendar: mockCalendar,
    biometrics: mockBiometrics,
    signals: mockSignals,
    history: mockHistory,
  };
}
