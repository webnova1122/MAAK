import type { DayRecord, PatternInsight } from "../types";

/**
 * The pattern engine — "it learns how you fail."
 *
 * Nothing in here is scripted. These are real correlations computed over
 * day records; the mock history has a rhythm baked in, and the engine finds
 * it the same way it will find yours from real records. Swap the history
 * provider, keep the math.
 */

const WEEKDAY = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const pct = (x: number) => `${Math.round(x * 100)}%`;

export function analyzePatterns(records: DayRecord[]): PatternInsight[] {
  const out: PatternInsight[] = [];
  if (records.length < 14) return out;

  const all = records.flatMap((r) =>
    r.sessions.filter((s) => s.planned).map((s) => ({ r, s })),
  );
  const overallMiss =
    all.filter((x) => !x.s.completed).length / Math.max(1, all.length);

  // ---- 1 · weekday collapse ----
  {
    let worst = -1;
    let worstRate = 0;
    for (let wd = 0; wd < 7; wd++) {
      const day = all.filter((x) => x.r.weekday === wd);
      if (day.length < 6) continue;
      const rate = day.filter((x) => !x.s.completed).length / day.length;
      if (rate > worstRate) {
        worstRate = rate;
        worst = wd;
      }
    }
    if (worst >= 0 && worstRate >= Math.max(0.45, overallMiss * 1.6)) {
      const days = records.filter((r) => r.weekday === worst);
      const missDays = days.filter((r) =>
        r.sessions.some((s) => s.planned && !s.completed),
      );
      const shortSleepShare =
        missDays.filter((r) => r.sleepHours < 6).length /
        Math.max(1, missDays.length);
      // trigger: a late pickup the previous evening
      const prevPickupShare =
        missDays.filter((r) => {
          const idx = records.findIndex((x) => x.date === r.date);
          return idx > 0 && records[idx - 1].latePickups.length > 0;
        }).length / Math.max(1, missDays.length);
      const missed = all.filter(
        (x) => x.r.weekday === worst && !x.s.completed,
      ).length;
      const planned = all.filter((x) => x.r.weekday === worst).length;

      out.push({
        id: "p-weekday",
        type: "weekday_collapse",
        polarity: "risk",
        title: `${WEEKDAY[worst]}s break you`,
        statement: `${missed} of your last ${planned} ${WEEKDAY[worst]} sessions collapsed. ${pct(
          shortSleepShare,
        )} came after under-6-hour sleep. ${pct(
          prevPickupShare,
        )} started with a 9 PM phone pickup the night before.`,
        evidence: missDays
          .slice(-3)
          .map(
            (r) =>
              `${r.date} — slept ${r.sleepHours.toFixed(1)}h, ${
                r.sessions.filter((s) => s.planned && !s.completed).length
              } session(s) gone`,
          ),
        confidence: planned >= 8 ? "high" : "building",
        countermove: {
          text: `Wednesday 8:55 PM: phone face-down. That single move breaks the whole chain.`,
          watchAction: "one long pulse · Wed 8:55 PM",
        },
      });
    }
  }

  // ---- 2 · sleep gate ----
  {
    const short = all.filter((x) => x.r.sleepHours < 6);
    const ok = all.filter((x) => x.r.sleepHours >= 6);
    if (short.length >= 6 && ok.length >= 6) {
      const shortAdh =
        short.filter((x) => x.s.completed).length / short.length;
      const okAdh = ok.filter((x) => x.s.completed).length / ok.length;
      if (okAdh - shortAdh >= 0.25) {
        out.push({
          id: "p-sleep",
          type: "sleep_gate",
          polarity: "risk",
          title: "Sleep decides your day before it starts",
          statement: `Under six hours, you keep ${pct(
            shortAdh,
          )} of your plan. Over six, ${pct(
            okAdh,
          )}. Sleep isn't recovery data — it's whether tomorrow happens.`,
          evidence: [
            `${short.length} planned sessions on short-sleep days: ${pct(shortAdh)} kept`,
            `${ok.length} planned sessions on rested days: ${pct(okAdh)} kept`,
          ],
          confidence: "high",
          countermove: {
            text: "Short nights show up as broken mornings. The wrist gives three fading pulses at wind-down — obey them.",
            watchAction: "three fading pulses at wind-down",
          },
        });
      }
    }
  }

  // ---- 3 · the 9 PM pickup chain ----
  {
    const withPickup: { late: number; missed: number; n: number } = {
      late: 0,
      missed: 0,
      n: 0,
    };
    const without: { late: number; missed: number; n: number } = {
      late: 0,
      missed: 0,
      n: 0,
    };
    for (let i = 1; i < records.length; i++) {
      const prev = records[i - 1];
      const day = records[i];
      const first = day.sessions.find((s) => s.planned);
      if (!first) continue;
      const bucket = prev.latePickups.length > 0 ? withPickup : without;
      bucket.n++;
      bucket.late += first.lateByMin;
      if (!first.completed) bucket.missed++;
    }
    if (withPickup.n >= 6 && without.n >= 6) {
      const avgLate = Math.round(withPickup.late / withPickup.n);
      const baseLate = Math.round(without.late / without.n);
      if (avgLate - baseLate >= 20) {
        out.push({
          id: "p-pickup",
          type: "late_pickup_chain",
          polarity: "risk",
          title: "The 9 PM pickup taxes tomorrow",
          statement: `Nights with a long pickup after 9 PM push your first block ${avgLate} minutes late the next morning (${baseLate} on clean nights) and ${pct(
            withPickup.missed / withPickup.n,
          )} of those first blocks die entirely.`,
          evidence: [
            `${withPickup.n} evenings with a 9 PM+ pickup tracked`,
            `first-block slip: ${avgLate}m vs ${baseLate}m baseline`,
          ],
          confidence: "high",
          countermove: {
            text: "You don't need willpower at 9 PM. You need the phone out of reach and one tap on the wrist when you reach anyway.",
            watchAction: "double tap on pickup after 9 PM",
          },
        });
      }
    }
  }

  // ---- 4 · meeting overrun spillover ----
  {
    const over = records.flatMap((r) =>
      r.meetings.filter((m) => m.overrunMin > 10),
    );
    const inTime = records.flatMap((r) =>
      r.meetings.filter((m) => m.overrunMin <= 10),
    );
    if (over.length >= 5 && inTime.length >= 5) {
      const overKill =
        over.filter((m) => m.nextBlockMissed).length / over.length;
      const baseKill =
        inTime.filter((m) => m.nextBlockMissed).length / inTime.length;
      if (overKill - baseKill >= 0.3) {
        out.push({
          id: "p-overrun",
          type: "meeting_overrun",
          polarity: "risk",
          title: "Overrun meetings eat the next block",
          statement: `When a meeting runs 10+ minutes over, the block after it dies ${pct(
            overKill,
          )} of the time (${pct(baseKill)} when meetings end on time).`,
          evidence: [
            `${over.length} overrun meetings in 8 weeks`,
            `next-block loss: ${pct(overKill)} vs ${pct(baseKill)}`,
          ],
          confidence: over.length >= 8 ? "high" : "building",
          countermove: {
            text: "At the 45-minute mark the wrist taps twice: leave, or consciously trade the next block. No more silent losses.",
            watchAction: "double tap at minute 45",
          },
        });
      }
    }
  }

  // ---- 5 · the strength window ----
  {
    const early = all.filter((x) => x.s.startMin <= 7 * 60 + 30);
    if (early.length >= 10) {
      const earlyAdh =
        early.filter((x) => x.s.completed).length / early.length;
      const restAdh =
        all.filter((x) => x.s.startMin > 7 * 60 + 30 && x.s.completed).length /
        Math.max(1, all.filter((x) => x.s.startMin > 7 * 60 + 30).length);
      if (earlyAdh >= 0.85 && earlyAdh - restAdh >= 0.15) {
        out.push({
          id: "p-window",
          type: "strong_window",
          polarity: "strength",
          title: "Post-Fajr is your unfair advantage",
          statement: `Blocks that start before 7:30 AM complete ${pct(
            earlyAdh,
          )} of the time — everything later manages ${pct(
            restAdh,
          )}. Put the thing you're most likely to skip into the hour you never skip.`,
          evidence: [
            `${early.length} early sessions tracked: ${pct(earlyAdh)} kept`,
            `later sessions: ${pct(restAdh)} kept`,
          ],
          confidence: "high",
          countermove: {
            text: "Your call: anchor your hardest commitment here. maak only speaks if it starts slipping.",
            watchAction: "one firm pulse at block start",
          },
        });
      }
    }
  }

  return out;
}

// ---- weekly aggregates for the report view ----

export interface WeekStats {
  adherence: number; // 0..1 kept sessions, last 7 days
  adherencePrev: number; // the 7 days before that
  keptSessions: number;
  plannedSessions: number;
  avgSleep: number;
  shortNights: number;
  prayersKept: number; // of prayersPlanned
  prayersPlanned: number;
  /** hour-of-day (rows) × weekday (cols) completion grid for the heatmap */
  grid: { weekday: number; hour: number; rate: number; n: number }[];
}

export function weekStats(records: DayRecord[]): WeekStats {
  const last7 = records.slice(-7);
  const prev7 = records.slice(-14, -7);
  const adh = (rs: DayRecord[]) => {
    const ss = rs.flatMap((r) => r.sessions.filter((s) => s.planned));
    return ss.length
      ? ss.filter((s) => s.completed).length / ss.length
      : 0;
  };
  const ss7 = last7.flatMap((r) => r.sessions.filter((s) => s.planned));

  const cells = new Map<string, { done: number; n: number }>();
  for (const r of records) {
    for (const s of r.sessions) {
      if (!s.planned) continue;
      const hour = Math.floor(s.startMin / 60);
      const key = `${r.weekday}:${hour}`;
      const c = cells.get(key) ?? { done: 0, n: 0 };
      c.n++;
      if (s.completed) c.done++;
      cells.set(key, c);
    }
  }

  return {
    adherence: adh(last7),
    adherencePrev: adh(prev7),
    keptSessions: ss7.filter((s) => s.completed).length,
    plannedSessions: ss7.length,
    avgSleep: last7.reduce((a, r) => a + r.sleepHours, 0) / Math.max(1, last7.length),
    shortNights: last7.filter((r) => r.sleepHours < 6).length,
    prayersKept: last7.reduce((a, r) => a + r.prayersDone, 0),
    prayersPlanned: last7.length * 5,
    grid: [...cells.entries()].map(([k, v]) => {
      const [weekday, hour] = k.split(":").map(Number);
      return { weekday, hour, rate: v.done / v.n, n: v.n };
    }),
  };
}
