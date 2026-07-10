/**
 * Canonical minute-marks for the simulated day, shared by the mock calendar
 * and mock signals so the story lines up:
 *
 *   · one meeting attended end-to-end (bot witnesses it)
 *   · one call missed while the wrist says "mall" → confrontation
 *   · a dentist appointment displaces the gym slot → maak understands,
 *     nothing breaks — and the gym happens at 8:35 PM anyway → KEPT
 *   · every prayer detected from motion alone
 */

export const N = {
  // events
  SYNC_START: 15 * 60, // 3:00 PM — maak weekly sync (attended, bot)
  SYNC_END: 15 * 60 + 45,
  CALL_START: 16 * 60 + 30, // 4:30 PM — physics group call (missed, unexplained)
  CALL_END: 17 * 60,
  DENTIST_START: 17 * 60, // 5:00 PM — displaces the gym slot
  DENTIST_END: 17 * 60 + 45,

  // signals
  STUDY_PICKUP: 6 * 60 + 7, // phone pickup mid-deep-work → drift nudge
  MALL_ENTER: 16 * 60 + 28, // Riyadh Park geofence — during the missed call
  WHATSAPP_PING: 16 * 60 + 52, // notification metadata from Yousef
  CLINIC_ENTER: 17 * 60 + 2, // dentist geofence — the visible reason
  GYM_LATE: 20 * 60 + 35, // 8:35 PM — the displaced gym, kept anyway

  // default commitment shape (what the persona declares in onboarding)
  STUDY_START: 5 * 60 + 50,
  GYM_START: 17 * 60,
  WINDDOWN_BASE: 21 * 60 + 45,
} as const;

export const MOSQUE_NAME = "Al Noor Mosque";
export const MALL_NAME = "Riyadh Park";
export const CLINIC_NAME = "Dr. Al-Amal Dental";
