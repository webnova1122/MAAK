/**
 * Real prayer times — not mocked.
 *
 * Uses the adhan library with the Umm al-Qura calculation method (the Saudi
 * standard). This is one of the pieces that is already "real" in phase one:
 * no watch, no API, pure astronomy.
 */
import { CalculationMethod, Coordinates, PrayerTimes } from "adhan";
import { minOfDay } from "./time";

// Riyadh. City selection comes later; the interface stays the same.
const RIYADH = new Coordinates(24.7136, 46.6753);

export interface PrayerDay {
  /** minutes after midnight, local */
  fajr: number;
  dhuhr: number;
  asr: number;
  maghrib: number;
  isha: number;
}

export const PRAYER_ORDER = [
  "fajr",
  "dhuhr",
  "asr",
  "maghrib",
  "isha",
] as const;

export type PrayerName = (typeof PRAYER_ORDER)[number];

export const PRAYER_LABEL: Record<PrayerName, { en: string; ar: string }> = {
  fajr: { en: "Fajr", ar: "الفجر" },
  dhuhr: { en: "Dhuhr", ar: "الظهر" },
  asr: { en: "Asr", ar: "العصر" },
  maghrib: { en: "Maghrib", ar: "المغرب" },
  isha: { en: "Isha", ar: "العشاء" },
};

export function prayerTimesFor(date: Date): PrayerDay {
  const params = CalculationMethod.UmmAlQura();
  const pt = new PrayerTimes(RIYADH, date, params);
  return {
    fajr: minOfDay(pt.fajr),
    dhuhr: minOfDay(pt.dhuhr),
    asr: minOfDay(pt.asr),
    maghrib: minOfDay(pt.maghrib),
    isha: minOfDay(pt.isha),
  };
}
