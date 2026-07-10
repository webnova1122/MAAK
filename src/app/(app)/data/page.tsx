"use client";

import {
  Banknote,
  Bot,
  CalendarDays,
  HeartPulse,
  MapPin,
  MessageSquareOff,
  MonitorSmartphone,
  Smartphone,
  Bell,
} from "lucide-react";
import { Card, Chip, ConfidenceChip, SectionLabel } from "@/components/ui/kit";
import { useDay } from "@/lib/useDay";

/**
 * The honesty page. Most apps hide their limits in a privacy policy; maak
 * leads with them. Automation you can trust starts with saying exactly what
 * can't be automated.
 */

interface Row {
  icon: React.ElementType;
  title: string;
  line: string;
  badge: { text: string; tone: "gold" | "vital" | "dim" | "bad" };
}

const PHASE_ONE: Row[] = [
  {
    icon: CalendarDays,
    title: "Calendar — Google / Outlook / Apple",
    line: "Fully automatic once connected — standard OAuth.",
    badge: { text: "automatic", tone: "vital" },
  },
  {
    icon: Bot,
    title: "Meeting attendance & notes",
    line: "A bot joins your calls and writes notes — the same APIs Otter and Fireflies run on.",
    badge: { text: "automatic", tone: "vital" },
  },
  {
    icon: MonitorSmartphone,
    title: "Android screen & app usage",
    line: "Automatic after one permission toggle.",
    badge: { text: "one toggle", tone: "vital" },
  },
  {
    icon: Smartphone,
    title: "iPhone screen & app usage",
    line: "Apple blocks pulling usage to our servers — on iPhone it stays on-device.",
    badge: { text: "restricted", tone: "gold" },
  },
  {
    icon: Banknote,
    title: "Spending — Saudi open banking",
    line: "With consent, real spending via SAMA-licensed providers like Lean — regulated, revocable.",
    badge: { text: "with consent", tone: "vital" },
  },
];

const PHASE_TWO: Row[] = [
  {
    icon: HeartPulse,
    title: "Heart rate, HRV, motion, sleep",
    line: "Phase one reads your existing wearable. Phase two: our hardware, zero third party.",
    badge: { text: "automatic", tone: "vital" },
  },
  {
    icon: Bell,
    title: "Notification-level signals",
    line: "Sees “message from Yousef” like any Bluetooth watch — sender and app, never the content.",
    badge: { text: "metadata only", tone: "gold" },
  },
];

const NEVER: Row[] = [
  {
    icon: MessageSquareOff,
    title: "WhatsApp & DM content",
    line: "End-to-end encrypted — not even Meta can read it, and maak never claims to.",
    badge: { text: "never", tone: "bad" },
  },
  {
    icon: MapPin,
    title: "In-person attendance",
    line: "Inferred from phone and wrist, never claimed certain — when unsure, you get the last word.",
    badge: { text: "inferred", tone: "gold" },
  },
];

function SourceRow({ r }: { r: Row }) {
  return (
    <div className="flex items-start gap-3.5 px-4 py-3.5">
      <r.icon size={17} className="mt-0.5 shrink-0 text-dim" strokeWidth={1.8} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium text-bone">{r.title}</span>
          <Chip tone={r.badge.tone}>{r.badge.text}</Chip>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-dim">{r.line}</p>
      </div>
    </div>
  );
}

export default function DataPage() {
  const { providers } = useDay();

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight">
          What maak reads.
          <br />
          And what it can&apos;t.
        </h1>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-dim">
          Near-zero input — not zero. The limits are why you can trust the
          rest.
        </p>
      </div>

      {/* the app-wide legend */}
      <Card className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <SectionLabel>everywhere in maak</SectionLabel>
        <span className="flex items-center gap-2 text-xs text-dim">
          <ConfidenceChip confidence="confirmed" /> evidence heard or measured
        </span>
        <span className="flex items-center gap-2 text-xs text-dim">
          <ConfidenceChip confidence="inferred" /> strong signal, honest doubt
        </span>
      </Card>

      <div>
        <SectionLabel className="mb-2">live in phase one — your phone</SectionLabel>
        <Card className="divide-y divide-bone/6 p-0">
          {PHASE_ONE.map((r) => (
            <SourceRow key={r.title} r={r} />
          ))}
        </Card>
      </div>

      <div>
        <div className="mb-2 flex items-baseline justify-between">
          <SectionLabel>with the maak watch</SectionLabel>
          <Chip tone="gold">phase two · concept</Chip>
        </div>
        <Card className="divide-y divide-bone/6 p-0">
          {PHASE_TWO.map((r) => (
            <SourceRow key={r.title} r={r} />
          ))}
        </Card>
      </div>

      <div>
        <SectionLabel className="mb-2">said out loud</SectionLabel>
        <Card className="divide-y divide-bone/6 border-dashed p-0">
          {NEVER.map((r) => (
            <SourceRow key={r.title} r={r} />
          ))}
        </Card>
      </div>

      {/* current wiring */}
      <div>
        <SectionLabel className="mb-2">wired right now</SectionLabel>
        <Card className="divide-y divide-bone/6 p-0">
          {Object.entries(providers).map(([key, p]) => (
            <div key={key} className="flex items-center justify-between px-4 py-3">
              <div>
                <div className="text-sm capitalize text-bone">{key}</div>
                <div className="mt-0.5 text-xs text-dim">{p.label}</div>
              </div>
              <Chip tone={p.connected ? "vital" : "dim"}>
                {p.connected ? "connected" : "simulated"}
              </Chip>
            </div>
          ))}
        </Card>
        <p className="mt-2 text-xs leading-relaxed text-dim-ink">
          Every source sits behind one adapter. Real connects, simulated
          retires — nothing else changes.
        </p>
      </div>
    </div>
  );
}
