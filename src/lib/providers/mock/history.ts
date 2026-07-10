import { addDays, format } from "date-fns";
import type { DayRecord } from "../../types";
import type { HistoryProvider } from "../types";
import { rng } from "../../rng";
import { mockBiometrics } from "./biometrics";

/**
 * MockHistoryProvider — eight weeks of a life with a real causal chain
 * baked in:
 *
 *   Wednesday ~9 PM  →  long phone pickup
 *   Thursday         →  short sleep → late start → study dies, gym dies
 *   post-Fajr blocks →  almost never fail
 *
 * The pattern engine does NOT know any of this. It finds it with real
 * arithmetic, the same way it will find your real rhythm from real records.
 */

/** evening pickups get their own seeded stream so any day can be replayed */
function pickupsFor(date: string, weekday: number): number[] {
  const r = rng(`pu:${date}`);
  // the Wednesday-night doomscroll (the trigger)
  if (weekday === 3 && r.chance(0.82)) return [21 * 60 + r.int(0, 25)];
  // occasional slips on other nights
  if (r.chance(0.18)) return [21 * 60 + r.int(20, 80)];
  return [];
}

export const mockHistory: HistoryProvider = {
  id: "mock-history",
  label: "Simulated 8-week history",
  connected: false,

  records(weeksBack: number, beforeDate: string): DayRecord[] {
    const out: DayRecord[] = [];
    const end = new Date(beforeDate + "T12:00:00");

    for (let i = weeksBack * 7; i >= 1; i--) {
      const d = addDays(end, -i);
      const date = format(d, "yyyy-MM-dd");
      const weekday = d.getDay();
      const r = rng(`hist:${date}`);
      const bio = mockBiometrics.dayFor(date);
      const shortSleep = bio.sleepHours < 6;

      const latePickups = pickupsFor(date, weekday);

      // last night's pickup drags this morning
      const prev = addDays(d, -1);
      const prevPickups = pickupsFor(format(prev, "yyyy-MM-dd"), prev.getDay());
      const dragged = prevPickups.length > 0 && r.chance(0.85);

      const sessions: DayRecord["sessions"] = [];

      // study — daily, post-Fajr slot. The chain: dragged + short sleep
      // pushes the start past the strength window, and the block dies.
      {
        let lateBy: number;
        if (dragged && shortSleep) lateBy = r.int(100, 155);
        else if (dragged) lateBy = r.int(30, 60);
        else lateBy = r.int(0, 12);
        const startMin = 5 * 60 + 50 + lateBy;
        const completed =
          startMin <= 7 * 60 + 30
            ? r.chance(0.95)
            : shortSleep
              ? r.chance(0.28)
              : r.chance(0.6);
        sessions.push({
          goalKind: "study",
          planned: true,
          completed,
          startMin,
          lateByMin: lateBy,
        });
      }

      // train — Sun / Tue / Thu / Sat
      if ([0, 2, 4, 6].includes(weekday)) {
        const completed =
          weekday === 4 && shortSleep ? r.chance(0.12) : r.chance(0.88);
        sessions.push({
          goalKind: "train",
          planned: true,
          completed,
          startMin: 17 * 60,
          lateByMin: completed ? r.int(0, 10) : 0,
        });
      }

      // meetings + overrun effect (Sun–Thu)
      const meetings: DayRecord["meetings"] = [];
      if (weekday <= 4) {
        const count = r.int(1, 2);
        for (let m = 0; m < count; m++) {
          const overrunMin = r.chance(0.35) ? r.int(12, 28) : r.int(0, 6);
          meetings.push({
            overrunMin,
            nextBlockMissed: overrunMin > 10 ? r.chance(0.72) : r.chance(0.12),
          });
        }
      }

      const prayersDone = shortSleep
        ? r.pick([3, 4, 4])
        : r.chance(0.85)
          ? 5
          : 4;

      out.push({
        date,
        weekday,
        sleepHours: bio.sleepHours,
        recovery: bio.recovery,
        latePickups,
        sessions,
        prayersDone,
        meetings,
      });
    }
    return out;
  },
};
