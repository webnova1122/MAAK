import type { HapticPattern } from "./types";

/**
 * The watch's five haptic words. On phones that support the Vibration API
 * (Android Chrome), playing a pattern actually vibrates — the closest a
 * browser gets to the wrist.
 */
export const HAPTIC: Record<
  HapticPattern,
  { name: string; ar: string; vibrate: number[]; glyph: ("dot" | "dash" | "gap")[]; when: string }
> = {
  begin: {
    name: "Begin",
    ar: "ابدأ",
    vibrate: [180],
    glyph: ["dash"],
    when: "a block you chose is starting — one firm pulse, five minutes out",
  },
  drift: {
    name: "Drift",
    ar: "انتبه",
    vibrate: [60, 70, 60],
    glyph: ["dot", "gap", "dot"],
    when: "attention left the block — phone up mid-focus, heart rate says sofa not squat",
  },
  save: {
    name: "Save",
    ar: "أدرِك",
    vibrate: [220, 90, 70],
    glyph: ["dash", "gap", "dot"],
    when: "last realistic window before a streak dies tonight",
  },
  logged: {
    name: "Logged",
    ar: "سُجِّل",
    vibrate: [45, 70, 45],
    glyph: ["dot", "dot"],
    when: "something completed and logged — you never touched a screen",
  },
  down: {
    name: "Down",
    ar: "اهدأ",
    vibrate: [120, 90, 90, 90, 60],
    glyph: ["dash", "gap", "dot", "gap", "dot"],
    when: "wind-down — the day is closing, let it",
  },
};

export function vibrate(pattern: HapticPattern): void {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    navigator.vibrate(HAPTIC[pattern].vibrate);
  }
}

/** tiny tactile tick for direct interactions (Android Chrome) */
export function buzz(ms: number | number[] = 8): void {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    navigator.vibrate(ms);
  }
}
