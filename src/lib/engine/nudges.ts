import type { NudgeEvent, Signal } from "../types";
import type { CommitmentInstance } from "../commitments/types";
import { fmtMin } from "../time";

/**
 * The nudge engine — what the maak watch will do, derived from the same
 * instances + signals every other screen uses. Five haptic words, spoken at
 * the exact moment they matter.
 */

export function deriveNudges(
  instances: CommitmentInstance[],
  signals: Signal[],
  nowMin: number,
  date: string,
  sleepMin: number,
): NudgeEvent[] {
  const out: NudgeEvent[] = [];
  let n = 0;
  const add = (
    atMin: number,
    pattern: NudgeEvent["pattern"],
    title: string,
    reason: string,
    outcome?: NudgeEvent["outcome"],
  ) =>
    out.push({
      id: `nd-${date}-${n++}`,
      date,
      atMin,
      pattern,
      title,
      reason,
      outcome: atMin <= nowMin ? outcome : undefined,
    });

  for (const i of instances) {
    if (i.startMin === undefined) continue;

    // begin — every timed commitment, 5 minutes out
    if (i.source !== "prayer") {
      add(
        i.startMin - 5,
        "begin",
        `${i.title} in 5`,
        "one firm pulse. your commitment, your wrist.",
        i.state === "kept" ? "acted" : i.state === "broken" ? "ignored" : undefined,
      );
    }

    // logged — kept without a single tap
    if (i.state === "kept" && i.keptAtMin !== undefined && i.verify !== "manual") {
      add(
        i.keptAtMin + 2,
        "logged",
        `${i.title} — kept`,
        `two soft taps at ${fmtMin(i.keptAtMin)}. zero screens.`,
        "acted",
      );
    }

    // save — displaced but the day window is still open
    if (i.state === "displaced" && i.endMin !== undefined) {
      add(
        i.endMin + 20,
        "save",
        `${i.title} — window open`,
        "long–short. the slot moved; the commitment didn't.",
      );
    }
  }

  // drift — a pickup during an active focus window
  for (const s of signals) {
    if (s.type !== "phone_pickup") continue;
    const inBlock = instances.find(
      (i) =>
        i.startMin !== undefined &&
        (i.verify === "stillness" || i.verify === "bot") &&
        s.atMin >= i.startMin &&
        s.atMin < (i.endMin ?? 0),
    );
    if (inBlock) {
      add(
        s.atMin + 1,
        "drift",
        `Drift — ${inBlock.title}`,
        `phone up mid-block. two taps; ${Number(s.meta.screenMin)}m later it was down.`,
        "acted",
      );
    }
  }

  // down — the day closes on your own lights-out
  add(
    sleepMin - 45,
    "down",
    "Wind-down",
    "three fading pulses. the day is done chasing you.",
  );

  return out.sort((a, b) => a.atMin - b.atMin);
}
