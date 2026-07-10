import type { CalendarEvent, MeetingBotState } from "../../types";
import type { CalendarProvider } from "../types";
import { rng } from "../../rng";
import { N } from "../narrative";

/**
 * MockCalendarProvider — a believable week for a student-founder in Riyadh.
 * Two anchor events exist every day so the full story is experienceable on
 * any date: a synced meeting the bot covers, and a call that gets missed.
 */
export const mockCalendar: CalendarProvider = {
  id: "mock-calendar",
  label: "Simulated calendar",
  connected: false,

  eventsFor(date: string): CalendarEvent[] {
    const weekday = new Date(date + "T12:00:00").getDay();
    const r = rng(`cal:${date}`);
    const events: CalendarEvent[] = [
      {
        id: `ev-sync-${date}`,
        date,
        title: "maak weekly sync",
        startMin: N.SYNC_START,
        endMin: N.SYNC_END,
        joinUrl: "https://zoom.us/j/8402219744",
        kind: "meeting",
      },
      {
        id: `ev-yousef-${date}`,
        date,
        title: "Physics group call — Yousef",
        startMin: N.CALL_START,
        endMin: N.CALL_END,
        joinUrl: "https://meet.google.com/kxa-pqrt-veo",
        kind: "meeting",
      },
      {
        id: `ev-dentist-${date}`,
        date,
        title: "Dentist — Dr. Al-Amal",
        startMin: N.DENTIST_START,
        endMin: N.DENTIST_END,
        kind: "personal",
      },
    ];
    // Sun–Thu (Saudi work week): the AI-strategy standup
    if (weekday >= 0 && weekday <= 4) {
      events.push({
        id: `ev-standup-${date}`,
        date,
        title: "Alsaif AI strategy standup",
        startMin: 10 * 60,
        endMin: 10 * 60 + 30,
        joinUrl: "https://meet.google.com/oda-standup",
        kind: "meeting",
      });
    }
    // occasional family block in the evening
    if (r.chance(0.4)) {
      events.push({
        id: `ev-family-${date}`,
        date,
        title: "Family dinner",
        startMin: 19 * 60 + 30,
        endMin: 20 * 60 + 30,
        kind: "personal",
      });
    }
    return events.sort((a, b) => a.startMin - b.startMin);
  },

  botState(event, date, nowMin): MeetingBotState {
    const missed = event.id.startsWith("ev-yousef");
    const { startMin: s, endMin: e } = event;

    if (!event.joinUrl) {
      return { eventId: event.id, phase: "scheduled", attended: "unknown" };
    }
    if (nowMin < s - 5)
      return { eventId: event.id, phase: "scheduled", attended: "unknown" };
    if (nowMin < s)
      return { eventId: event.id, phase: "joining", attended: "unknown" };

    if (missed) {
      // bot joined; six minutes in, still nobody on your side of the audio
      if (nowMin < s + 6)
        return { eventId: event.id, phase: "listening", attended: "unknown" };
      return { eventId: event.id, phase: "no_audio", attended: "absent" };
    }

    if (nowMin < e)
      return { eventId: event.id, phase: "listening", attended: "confirmed" };
    if (nowMin < e + 3)
      return { eventId: event.id, phase: "ended", attended: "confirmed" };

    return {
      eventId: event.id,
      phase: "notes_ready",
      attended: "confirmed",
      notes: {
        summary: [
          "Phase-one scope locked: app only, existing wearables, no hardware spend.",
          "Pattern report is the screen that lands — lead every walkthrough with it.",
          "Copy pass agreed: cut anything that sounds generated.",
        ],
        actions: [
          "Send deck v2 to Dani — tomorrow 10:00 AM",
          "Draft the honest data-sources page for review",
        ],
      },
    };
  },
};
