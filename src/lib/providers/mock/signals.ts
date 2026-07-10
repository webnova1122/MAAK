import type { Signal } from "../../types";
import type { SignalsProvider } from "../types";
import { prayerTimesFor, PRAYER_ORDER } from "../../prayer";
import { CLINIC_NAME, MALL_NAME, MOSQUE_NAME, N } from "../narrative";

/**
 * MockSignalsProvider — the raw sensor stream a phone + watch would emit.
 *
 * Notification signals carry metadata only (app, sender). Never content.
 * That is not a mock limitation — it is how ANCS/NotificationListener work,
 * and it is the boundary maak keeps forever.
 */
export const mockSignals: SignalsProvider = {
  id: "mock-signals",
  label: "Simulated phone + wrist",
  connected: false,

  signalsFor(date: string, uptoMin: number): Signal[] {
    const p = prayerTimesFor(new Date(date + "T12:00:00"));
    const s: Signal[] = [];
    let n = 0;
    const add = (
      atMin: number,
      type: Signal["type"],
      confidence: Signal["confidence"],
      meta: Signal["meta"],
    ) => s.push({ id: `sig-${date}-${n++}`, date, atMin, type, confidence, meta });

    // wake
    add(p.fajr - 9, "motion_pattern", "inferred", {
      pattern: "wake",
      note: "movement after 5h32m still",
    });

    // Fajr at the mosque — geofence + the motion signature
    add(p.fajr + 4, "geofence", "inferred", { place: MOSQUE_NAME, dir: "enter" });
    add(p.fajr + 11, "motion_pattern", "inferred", {
      pattern: "ruku-sujood",
      cycles: 4,
      match: 0.94,
    });

    // deep-work block: one pickup, dropped fast after the wrist tap
    add(N.STUDY_PICKUP, "phone_pickup", "confirmed", {
      screenMin: 4,
      during: "Deep work — physics",
    });

    // stillness through the rest of the study block (focus evidence)
    add(N.STUDY_START + 30, "motion_pattern", "inferred", {
      pattern: "still-focus",
      minutes: 52,
    });

    // Dhuhr — motion alone, no button
    add(p.dhuhr + 8, "motion_pattern", "inferred", {
      pattern: "ruku-sujood",
      cycles: 4,
      match: 0.92,
    });

    // weekly sync bot lifecycle
    add(N.SYNC_START - 5, "meeting_bot", "confirmed", { phase: "joined", event: "maak weekly sync" });
    add(N.SYNC_END, "meeting_bot", "confirmed", { phase: "ended", event: "maak weekly sync" });
    add(N.SYNC_END + 3, "meeting_bot", "confirmed", { phase: "notes", event: "maak weekly sync" });

    // the missed call: wrist at the mall, bot hears nobody
    add(N.MALL_ENTER, "geofence", "inferred", { place: MALL_NAME, dir: "enter" });
    add(N.CALL_START - 5, "meeting_bot", "confirmed", { phase: "joined", event: "Physics group call" });
    add(N.CALL_START + 6, "meeting_bot", "confirmed", { phase: "no_audio", event: "Physics group call" });
    add(N.WHATSAPP_PING, "notification", "confirmed", {
      app: "WhatsApp",
      from: "Yousef",
      note: "metadata only — content stays encrypted",
    });

    // Asr
    add(p.asr + 12, "motion_pattern", "inferred", {
      pattern: "ruku-sujood",
      cycles: 4,
      match: 0.9,
    });

    // the dentist — the visible reason the gym slot moves
    add(N.CLINIC_ENTER, "geofence", "inferred", {
      place: CLINIC_NAME,
      dir: "enter",
    });

    // Maghrib + Isha
    add(p.maghrib + 6, "motion_pattern", "inferred", {
      pattern: "ruku-sujood",
      cycles: 3,
      match: 0.93,
    });
    add(p.isha + 9, "motion_pattern", "inferred", {
      pattern: "ruku-sujood",
      cycles: 4,
      match: 0.91,
    });

    // the displaced gym, kept anyway — no taps, nothing broke
    add(N.GYM_LATE, "geofence", "inferred", { place: "Fitness Time", dir: "enter" });
    add(N.GYM_LATE + 4, "motion_pattern", "inferred", {
      pattern: "gym-strength",
      minutes: 43,
      avgHr: 132,
    });

    // wind-down: phone goes face-down
    add(N.WINDDOWN_BASE - 45 + 2, "phone_pickup", "confirmed", {
      screenMin: 9,
      during: "evening",
    });

    return s
      .filter((sig) => sig.atMin <= uptoMin)
      .sort((a, b) => a.atMin - b.atMin);
  },
};
