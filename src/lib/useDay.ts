"use client";

import { useEffect, useMemo } from "react";
import { getProviders } from "./providers";
import { buildInstances, verifyInstances } from "./commitments/instances";
import { learnHabits } from "./commitments/learner";
import { computeRank } from "./commitments/rank";
import { analyzePatterns, weekStats } from "./engine/patterns";
import { deriveNudges } from "./engine/nudges";
import { catchupsFor, moveToday, progressFor } from "./goals/engine";
import { prayerTimesFor } from "./prayer";
import { fmtDate, minOfDay, sleepMinFor, useNow } from "./time";
import { useApp } from "./store";
import type { Intent } from "./types";
import type {
  CommitmentInstance,
  MissResolution,
} from "./commitments/types";

export type DayInstance = CommitmentInstance & {
  resolution?: MissResolution;
  /** the goal this block advances, resolved live — never stored */
  goal?: {
    id: string;
    title: string;
    pct: number;
    next?: { itemId: string; title: string };
  };
};

/**
 * One hook, the whole day. Screens read from here; nothing below the
 * provider interfaces leaks upward. maak builds nothing — it witnesses
 * what you committed to and keeps the record.
 */
export function useDay() {
  const now = useNow(20_000);
  const app = useApp();

  useEffect(() => {
    if (!app.hydrated) void app.hydrate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [app.hydrated]);

  const date = fmtDate(now);
  const nowMin = minOfDay(now);

  const day = useMemo(() => {
    const providers = getProviders();
    const prayers = prayerTimesFor(now);
    const bio = providers.biometrics.dayFor(date);
    const events = providers.calendar.eventsFor(date);
    const signals = providers.signals.signalsFor(date, nowMin);
    const records = providers.history.records(8, date);

    const profile = app.profile ?? {
      name: "you",
      wakeMin: 5 * 60 + 15,
      sleepMin: 22 * 60 + 45,
      prayersEnabled: true,
      city: "riyadh" as const,
      onboardedAt: "",
    };

    const sleepMin = sleepMinFor(profile.sleepMin);

    const raw = buildInstances({
      date,
      commitments: app.commitments,
      events,
      prayers,
      prayersEnabled: profile.prayersEnabled,
    });

    // goals — the arithmetic that makes outcomes possible
    const goalProgress = app.goals
      .filter((g) => !g.archivedAt)
      .map((g) => progressFor(g, app.pathItems, date));
    const activeGoals = goalProgress.filter((gp) => !gp.goal.achievedAt);
    const activeById = new Map(activeGoals.map((gp) => [gp.goal.id, gp]));

    const instances: DayInstance[] = verifyInstances({
      instances: raw,
      events,
      signals,
      nowMin,
      sleepMin,
      manualDone: app.manualDone,
      resolutions: app.missResolutions,
    }).map((i) => {
      const gp = i.goalId ? activeById.get(i.goalId) : undefined;
      return {
        ...i,
        resolution: app.missResolutions[i.id],
        goal: gp
          ? {
              id: gp.goal.id,
              title: gp.goal.title,
              pct: gp.pct,
              next: gp.nextItems[0]
                ? { itemId: gp.nextItems[0].id, title: gp.nextItems[0].title }
                : undefined,
            }
          : undefined,
      };
    });

    const behindGoals = activeGoals.filter((gp) => gp.status === "behind");
    const moveTodayItems = moveToday(activeGoals, instances);
    const catchups = behindGoals.flatMap((gp) =>
      catchupsFor(
        gp,
        app.commitments.filter(
          (c) => c.goalId === gp.goal.id && !c.archived && c.days !== undefined,
        ),
        date,
      ),
    );
    const advancedUnits7 = app.pathItems
      .filter(
        (i) =>
          i.doneAt &&
          (now.getTime() - new Date(i.doneAt).getTime()) / 86_400_000 < 7,
      )
      .reduce((s, i) => s + i.units, 0);

    // yesterday's unanswered breaks don't dissolve at midnight — they wait.
    // (only if maak was already witnessing yesterday: onboarding day 1 has
    // no past to answer for.)
    const yd = new Date(now);
    yd.setDate(yd.getDate() - 1);
    const ydate = fmtDate(yd);
    const witnessedYesterday =
      app.profile !== null && fmtDate(new Date(app.profile.onboardedAt)) <= ydate;
    let carried: DayInstance[] = [];
    if (witnessedYesterday) {
      const ydPrayers = prayerTimesFor(yd);
      const ydEvents = providers.calendar.eventsFor(ydate);
      carried = verifyInstances({
        instances: buildInstances({
          date: ydate,
          commitments: app.commitments.filter(
            (c) =>
              c.dueDate === undefined &&
              fmtDate(new Date(c.createdAt)) <= ydate,
          ),
          events: ydEvents,
          prayers: ydPrayers,
          prayersEnabled: profile.prayersEnabled,
        }),
        events: ydEvents,
        signals: providers.signals.signalsFor(ydate, 24 * 60),
        nowMin: 24 * 60 + 12 * 60, // the day is fully over
        sleepMin,
        manualDone: app.manualDone,
        resolutions: app.missResolutions,
      })
        .filter(
          (i) =>
            i.state === "broken" &&
            !app.missResolutions[i.id] &&
            i.source !== "prayer", // prayers are witnessed, not chased across days
        )
        .map((i) => ({ ...i, resolution: app.missResolutions[i.id] }));
    }

    const nudges = deriveNudges(instances, signals, nowMin, date, sleepMin);
    const patterns = analyzePatterns(records);
    const week = weekStats(records);
    const rank = computeRank(records, app.debts, app.pledges);
    const proposals = learnHabits(app.commitments, app.proposalDecisions).filter(
      (p) => p.status === "proposed",
    );

    // context = calendar items that aren't enforceable (no link, no bot)
    const contextEvents = events.filter((e) => !e.joinUrl);
    const bots = events
      .filter((e) => e.joinUrl)
      .map((e) => ({
        event: e,
        state: providers.calendar.botState(e, date, nowMin),
      }));

    const confrontation =
      carried[0] ??
      instances.find((i) => i.state === "broken" && !i.resolution);

    const scored = instances.filter((i) => i.state !== "pending" && i.state !== "active" && i.state !== "watching");
    const keptToday = instances.filter((i) => i.state === "kept").length;
    const brokenToday = scored.filter((i) => i.state === "broken").length;
    const totalToday = instances.length;

    const current = instances.find((i) => i.state === "active");
    const next = instances.find(
      (i) => i.state === "pending" && i.startMin !== undefined && i.startMin > nowMin,
    );

    const openDebts = app.debts.filter((d) => d.status === "owed");
    const openPledges = app.pledges.filter((p) => p.status === "owed");
    const pendingPartner = app.partnerNotes.filter((n) => n.status === "pending");

    const atMall = signals.some(
      (s) => s.type === "geofence" && s.meta.place === "Riyadh Park",
    );
    const intentDue: Intent | undefined = app.intents.find(
      (i) =>
        (i.status === "open" || i.status === "deferred") &&
        (i.reviewOn <= date || atMall),
    );

    return {
      now,
      date,
      nowMin,
      profile: app.profile,
      prayers,
      bio,
      events,
      contextEvents,
      bots,
      signals,
      instances,
      nudges,
      patterns,
      week,
      records,
      rank,
      proposals,
      confrontation,
      keptToday,
      brokenToday,
      totalToday,
      current,
      next,
      openDebts,
      openPledges,
      pendingPartner,
      intents: app.intents,
      intentDue,
      atMall,
      goalProgress,
      activeGoals,
      behindGoals,
      moveTodayItems,
      catchups,
      advancedUnits7,
      providers: {
        calendar: { label: providers.calendar.label, connected: providers.calendar.connected },
        biometrics: { label: providers.biometrics.label, connected: providers.biometrics.connected },
        signals: { label: providers.signals.label, connected: providers.signals.connected },
        history: { label: providers.history.label, connected: providers.history.connected },
      },
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    date,
    nowMin,
    app.profile,
    app.commitments,
    app.intents,
    app.manualDone,
    app.missResolutions,
    app.debts,
    app.pledges,
    app.partnerNotes,
    app.proposalDecisions,
    app.goals,
    app.pathItems,
  ]);

  return { ...day, hydrated: app.hydrated, app };
}

export type Day = ReturnType<typeof useDay>;
