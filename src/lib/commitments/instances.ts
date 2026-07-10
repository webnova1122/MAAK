import type { CalendarEvent, Signal } from "../types";
import type {
  Commitment,
  CommitmentInstance,
  MissResolution,
} from "./types";
import type { PrayerDay } from "../prayer";
import { PRAYER_LABEL, PRAYER_ORDER } from "../prayer";
import { fmtMin } from "../time";

/**
 * Instances: your commitments, one day at a time — built only from what YOU
 * put in (declared / calendar / adopted), then verified passively.
 *
 * The one rule that makes maak follow you instead of the reverse:
 * a missed slot with a visible reason is DISPLACED, not broken — and if the
 * evidence shows up later in the day, it's KEPT, no taps, nothing to fix.
 * Only unexplained misses confront you.
 */

const GRACE_MIN = 25; // window passed → "watching" this long before judging

export function buildInstances(opts: {
  date: string;
  commitments: Commitment[];
  events: CalendarEvent[];
  prayers: PrayerDay;
  prayersEnabled: boolean;
}): CommitmentInstance[] {
  const { date, commitments, events, prayers, prayersEnabled } = opts;
  const weekday = new Date(date + "T12:00:00").getDay();
  const out: CommitmentInstance[] = [];

  // prayers — standing commitments, same rules as everything else
  if (prayersEnabled) {
    for (const name of PRAYER_ORDER) {
      out.push({
        id: `prayer-${name}@${date}`,
        commitmentId: `prayer-${name}`,
        date,
        title: PRAYER_LABEL[name].en,
        source: "prayer",
        verify: "motion",
        startMin: prayers[name],
        endMin: prayers[name] + 25,
        state: "pending",
        evidence: [],
      });
    }
  }

  // declared / learned blocks + today's tasks
  for (const c of commitments) {
    if (c.archived) continue;
    if (c.days && c.startMin !== undefined) {
      if (!c.days.includes(weekday)) continue;
      out.push({
        id: `${c.id}@${date}`,
        commitmentId: c.id,
        date,
        title: c.title,
        source: c.source,
        verify: c.verify,
        startMin: c.startMin,
        endMin: c.startMin + (c.durationMin ?? 60),
        goalId: c.goalId,
        state: "pending",
        evidence: [],
        stakeSar: c.stakeSar,
        partnerFlag: c.partnerFlag,
        escalate: c.escalate,
      });
    } else if (c.dueDate !== undefined && c.dueDate <= date) {
      // overdue tasks don't vanish at midnight — they follow you until
      // confirmed, or answered for. instance id stays keyed to the due date
      // so a done-tap on the due day holds. a timed one-off (catch-up
      // block) keeps its window only on its own day.
      const timedToday = c.dueDate === date && c.startMin !== undefined;
      out.push({
        id: `${c.id}@${c.dueDate}`,
        commitmentId: c.id,
        date,
        title: c.title,
        source: c.source,
        verify: c.verify,
        dueDate: c.dueDate,
        startMin: timedToday ? c.startMin : undefined,
        endMin: timedToday ? c.startMin! + (c.durationMin ?? 60) : undefined,
        goalId: c.goalId,
        state: "pending",
        evidence: [],
        stakeSar: c.stakeSar,
        partnerFlag: c.partnerFlag,
        escalate: c.escalate,
      });
    }
  }

  // calendar meetings with a link — the bot can witness them, so they count
  for (const ev of events) {
    if (!ev.joinUrl) continue; // linkless events are context + possible displacers
    out.push({
      id: `cal-${ev.id}@${date}`,
      commitmentId: `cal-${ev.id}`,
      date,
      title: ev.title,
      source: "calendar",
      verify: "bot",
      startMin: ev.startMin,
      endMin: ev.endMin,
      state: "pending",
      evidence: [],
    });
  }

  return out.sort(
    (a, b) => (a.startMin ?? 24 * 60) - (b.startMin ?? 24 * 60),
  );
}

// ---------------------------------------------------------------- verify

function evidenceFor(
  inst: CommitmentInstance,
  signals: Signal[],
  pad = 20,
): { hit: Signal; note: string } | null {
  const inWindow = (s: Signal) =>
    inst.startMin === undefined ||
    (s.atMin >= (inst.startMin ?? 0) - pad &&
      s.atMin <= (inst.endMin ?? 24 * 60) + pad);

  switch (inst.verify) {
    case "motion": {
      const wanted =
        inst.source === "prayer" ? ["ruku-sujood"] : ["gym-strength", "run", "walk"];
      const hit = signals.find(
        (s) =>
          s.type === "motion_pattern" &&
          wanted.includes(String(s.meta.pattern)) &&
          inWindow(s),
      );
      if (!hit) return null;
      const m = hit.meta.match
        ? `wrist ${Math.round(Number(hit.meta.match) * 100)}%`
        : `${hit.meta.minutes ?? ""}m ${String(hit.meta.pattern)}`;
      return { hit, note: m };
    }
    case "stillness": {
      const hit = signals.find(
        (s) =>
          s.type === "motion_pattern" &&
          s.meta.pattern === "still-focus" &&
          inWindow(s),
      );
      return hit ? { hit, note: "phone untouched · wrist still" } : null;
    }
    case "bot": {
      const no = signals.find(
        (s) =>
          s.type === "meeting_bot" && s.meta.phase === "no_audio" && inWindow(s),
      );
      if (no) return null;
      const hit = signals.find(
        (s) =>
          s.type === "meeting_bot" &&
          (s.meta.phase === "ended" || s.meta.phase === "notes") &&
          inWindow(s),
      );
      return hit ? { hit, note: "bot heard you · notes ready" } : null;
    }
    case "geofence": {
      const hit = signals.find((s) => s.type === "geofence" && inWindow(s));
      return hit ? { hit, note: `at ${String(s_place(hit))}` } : null;
    }
    default:
      return null;
  }
}

function s_place(s: Signal): string {
  return String(s.meta.place ?? "location");
}

/** a linkless calendar event with location evidence can displace a block */
function findDisplacer(
  inst: CommitmentInstance,
  events: CalendarEvent[],
  signals: Signal[],
): string | undefined {
  if (inst.startMin === undefined) return undefined;
  for (const ev of events) {
    if (ev.joinUrl) continue;
    const overlaps =
      ev.startMin < (inst.endMin ?? 0) + 15 && (inst.startMin ?? 0) - 15 < ev.endMin;
    if (!overlaps) continue;
    const attended = signals.some(
      (s) =>
        s.type === "geofence" &&
        s.atMin >= ev.startMin - 30 &&
        s.atMin <= ev.endMin + 15,
    );
    if (attended) return ev.title;
  }
  return undefined;
}

export function verifyInstances(opts: {
  instances: CommitmentInstance[];
  events: CalendarEvent[];
  signals: Signal[];
  nowMin: number;
  sleepMin: number;
  manualDone: Record<string, number>; // instanceId → atMin
  resolutions: Record<string, MissResolution>;
}): CommitmentInstance[] {
  const { instances, events, signals, nowMin, sleepMin, manualDone } = opts;

  return instances.map((raw) => {
    const inst: CommitmentInstance = { ...raw, evidence: [...raw.evidence] };

    // manual verify — the only tap in the system. still judged:
    // a due-today task left unconfirmed past its date is broken, not gone.
    if (inst.verify === "manual") {
      const at = manualDone[inst.id];
      if (at !== undefined) {
        inst.state = "kept";
        inst.keptAtMin = at;
        inst.evidence.push(`you confirmed · ${fmtMin(at)}`);
        return inst;
      }
      if (inst.dueDate !== undefined) {
        if (inst.dueDate < inst.date) {
          inst.state = "broken";
          inst.evidence.push(`due ${inst.dueDate} · never confirmed`);
        } else {
          inst.state = "pending";
        }
        return inst;
      }
      // timed manual block: window logic below judges it like the rest,
      // with your tap as the only accepted evidence
      if (inst.startMin !== undefined && inst.endMin !== undefined) {
        if (nowMin < inst.startMin) inst.state = "pending";
        else if (nowMin < inst.endMin) inst.state = "active";
        else if (nowMin < inst.endMin + GRACE_MIN) {
          inst.state = "watching";
          inst.evidence.push("no tap yet · still open");
        } else {
          const displacer = findDisplacer(inst, events, signals);
          if (displacer && nowMin < opts.sleepMin) {
            inst.state = "displaced";
            inst.displacedBy = displacer;
            inst.evidence.push(`displaced by ${displacer}`, "tap when done");
          } else {
            inst.state = "broken";
            inst.evidence.push("window closed · no tap");
          }
        }
        return inst;
      }
      inst.state = "pending";
      return inst;
    }

    // an overdue sensor-verified one-off can't sit pending forever
    if (inst.dueDate !== undefined && inst.dueDate < inst.date) {
      inst.state = "broken";
      inst.evidence.push(`due ${inst.dueDate} · no evidence`);
      return inst;
    }

    // timed things
    if (inst.startMin !== undefined && inst.endMin !== undefined) {
      const ev = evidenceFor(inst, signals);

      // bot silence during the window is positive evidence of absence
      const botAbsent =
        inst.verify === "bot" &&
        signals.some(
          (s) =>
            s.type === "meeting_bot" &&
            s.meta.phase === "no_audio" &&
            s.atMin >= inst.startMin! &&
            s.atMin <= inst.endMin! + 10,
        );

      if (ev && !botAbsent) {
        inst.state = "kept";
        inst.keptAtMin = ev.hit.atMin;
        inst.evidence.push(ev.note);
        return inst;
      }

      if (nowMin < inst.startMin) {
        inst.state = "pending";
        return inst;
      }
      if (nowMin < inst.endMin && !botAbsent) {
        inst.state = "active";
        return inst;
      }

      // window passed (or bot heard nobody). visible reason?
      const displacer = findDisplacer(inst, events, signals);
      if (displacer && !botAbsent) {
        inst.displacedBy = displacer;
        // evidence later in the day still keeps it — no taps, nothing broke
        const late = evidenceFor(
          inst,
          signals.filter((s) => s.atMin > inst.endMin!),
          24 * 60,
        );
        if (late) {
          inst.state = "kept";
          inst.keptAtMin = late.hit.atMin;
          inst.evidence.push(
            `displaced by ${displacer}`,
            `kept ${fmtMin(late.hit.atMin)} · ${late.note}`,
          );
        } else if (nowMin < sleepMin) {
          inst.state = "displaced";
          inst.evidence.push(
            `displaced by ${displacer}`,
            `window open until ${fmtMin(sleepMin)}`,
          );
        } else {
          inst.state = "broken";
          inst.evidence.push(`displaced by ${displacer} · window closed`);
        }
        return inst;
      }

      if (botAbsent) {
        inst.state = "broken";
        inst.evidence.push("bot heard nobody on your side");
        const where = [...signals]
          .reverse()
          .find((s) => s.type === "geofence" && s.atMin <= inst.endMin!);
        if (where)
          inst.evidence.push(
            `wrist · ${s_place(where)} since ${fmtMin(where.atMin)}`,
          );
        return inst;
      }

      if (nowMin < inst.endMin + GRACE_MIN) {
        inst.state = "watching";
        inst.evidence.push("no evidence yet · still looking");
        return inst;
      }

      inst.state = "broken";
      inst.evidence.push("no evidence in the window");
      return inst;
    }

    return inst;
  });
}
