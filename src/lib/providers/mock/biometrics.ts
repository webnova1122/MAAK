import type { BiometricsDay } from "../../types";
import type { BiometricsProvider } from "../types";
import { rng } from "../../rng";
import { fmtDate } from "../../time";

/**
 * MockBiometricsProvider — a plausible physiology, deterministic per date.
 *
 * "Today" is always a short-sleep day (5h32m → recovery 34) so the plan
 * rebuild is experienceable on first open. History follows the engineered
 * weekly rhythm the pattern engine is meant to catch: Wednesday-night phone,
 * short Thursday sleep.
 */
export const mockBiometrics: BiometricsProvider = {
  id: "mock-biometrics",
  label: "Simulated wearable",
  connected: false,

  dayFor(date: string): BiometricsDay {
    const today = fmtDate(new Date());
    if (date === today) {
      return {
        date,
        sleepHours: 5.53, // 5h32m
        sleepStartMin: 24 * 60 + 52, // 12:52 AM
        recovery: 34,
        hrv: 38,
        rhr: 61,
      };
    }
    const weekday = new Date(date + "T12:00:00").getDay();
    const r = rng(`bio:${date}`);
    // Thursday = short-sleep day most weeks (the pattern)
    const short = weekday === 4 && r.chance(0.8);
    const sleepHours = short
      ? 4.9 + r.next() * 0.9
      : 6.1 + r.next() * 1.8;
    const recovery = Math.round(
      Math.min(
        98,
        Math.max(15, (sleepHours - 4.5) * 26 + (r.next() - 0.5) * 18),
      ),
    );
    return {
      date,
      sleepHours: Math.round(sleepHours * 100) / 100,
      sleepStartMin: 23 * 60 + r.int(0, 110),
      recovery,
      hrv: Math.round(34 + recovery * 0.45 + r.int(-4, 4)),
      rhr: Math.round(68 - recovery * 0.12 + r.int(-2, 2)),
    };
  },
};
