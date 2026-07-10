"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Play } from "lucide-react";
import { cn } from "@/lib/cn";
import { Card, Chip, SectionLabel } from "@/components/ui/kit";
import { HapticGlyph } from "@/components/HapticGlyph";
import { HAPTIC, vibrate } from "@/lib/haptics";
import { fmtMin } from "@/lib/time";
import { useDay } from "@/lib/useDay";
import type { HapticPattern } from "@/lib/types";

/**
 * The maak watch — concept, phase two. Nothing physical exists today and
 * this page never pretends otherwise. What it shows is the point of the
 * device: no screen, five haptic words, spoken at the exact moment you'd
 * normally quit.
 */

const PATTERNS: HapticPattern[] = ["begin", "drift", "save", "logged", "down"];

export default function WatchPage() {
  const { nudges, nowMin } = useDay();
  const [playing, setPlaying] = useState<HapticPattern | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const play = (p: HapticPattern) => {
    setPlaying(p);
    vibrate(p);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setPlaying(null), 2600);
  };

  const fired = nudges.filter((n) => n.atMin <= nowMin);
  const upcoming = nudges.filter((n) => n.atMin > nowMin);

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">
            The watch.
          </h1>
          <p className="mt-1 text-sm text-dim">
            A wrist that knows your plan.
          </p>
        </div>
        <Chip tone="gold" className="mt-1 shrink-0">
          concept · phase two
        </Chip>
      </div>

      {/* the device */}
      <Card className="flex flex-col items-center py-10">
        <WatchSim playing={playing} />
        <p className="mt-6 max-w-sm text-center text-sm leading-relaxed text-dim">
          One light, one motor, five words. Tap one — Android phones vibrate
          it.
        </p>
      </Card>

      {/* vocabulary */}
      <div>
        <SectionLabel className="mb-2">the five words</SectionLabel>
        <Card className="divide-y divide-bone/6 p-0">
          {PATTERNS.map((p) => (
            <button
              key={p}
              onClick={() => play(p)}
              className="flex w-full items-center gap-4 px-4 py-3.5 text-left transition-colors hover:bg-bone/4"
            >
              <div className="w-14 shrink-0">
                <HapticGlyph pattern={p} playing={playing === p} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2">
                  <span className="font-display text-base font-semibold">
                    {HAPTIC[p].name}
                  </span>
                  <span
                    className="text-xs text-gold"
                    style={{ fontFamily: "var(--font-arabic)" }}
                  >
                    {HAPTIC[p].ar}
                  </span>
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-dim">
                  {HAPTIC[p].when}
                </p>
              </div>
              <Play
                size={15}
                className={cn(
                  "shrink-0",
                  playing === p ? "text-gold" : "text-dim-ink",
                )}
              />
            </button>
          ))}
        </Card>
      </div>

      {/* screenless on purpose */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="bone-panel rounded-2xl p-5">
          <SectionLabel className="text-dim-ink">every other wearable</SectionLabel>
          <p className="mt-3 font-display text-2xl font-bold leading-snug tracking-tight text-ink">
            You check a screen to learn you&apos;re behind.
          </p>
          <p className="tnum mt-4 font-mono text-xs text-dim-ink">
            ~49 glances a day · after the moment already passed
          </p>
        </div>
        <div className="ink-glow rounded-2xl border border-gold/25 p-5">
          <SectionLabel className="text-gold">maak</SectionLabel>
          <p className="mt-3 font-display text-2xl font-bold leading-snug tracking-tight text-bone">
            Your wrist speaks first — before you&apos;d even think to check.
          </p>
          <p className="tnum mt-4 font-mono text-xs text-dim">
            0 glances · at the exact moment you&apos;d normally quit
          </p>
        </div>
      </div>

      {/* today on the wrist */}
      <div>
        <div className="mb-2 flex items-baseline justify-between">
          <SectionLabel>today on the wrist</SectionLabel>
          <span className="font-mono text-[10px] text-dim-ink">
            derived from the same plan + signals as everything else
          </span>
        </div>
        <Card className="divide-y divide-bone/6 p-0">
          {fired.length === 0 && (
            <p className="px-4 py-6 text-center text-sm text-dim">
              Nothing yet — scrub the day forward and watch the wrist wake up.
            </p>
          )}
          {fired.map((n) => (
            <div key={n.id} className="flex items-center gap-4 px-4 py-3">
              <span className="tnum w-16 shrink-0 font-mono text-xs text-dim">
                {fmtMin(n.atMin)}
              </span>
              <div className="w-12 shrink-0">
                <HapticGlyph pattern={n.pattern} size="sm" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm text-bone">{n.title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-dim">
                  {n.reason}
                </p>
              </div>
              {n.outcome && (
                <Chip tone={n.outcome === "acted" ? "vital" : "bad"}>
                  {n.outcome}
                </Chip>
              )}
            </div>
          ))}
          {upcoming.slice(0, 3).map((n) => (
            <div
              key={n.id}
              className="flex items-center gap-4 px-4 py-3 opacity-45"
            >
              <span className="tnum w-16 shrink-0 font-mono text-xs text-dim">
                {fmtMin(n.atMin)}
              </span>
              <div className="w-12 shrink-0">
                <HapticGlyph pattern={n.pattern} size="sm" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm text-bone">{n.title}</p>
              </div>
              <Chip>scheduled</Chip>
            </div>
          ))}
        </Card>
      </div>

      {/* the honesty boundary */}
      <p className="rounded-2xl border border-dashed border-bone/15 p-4 text-xs leading-relaxed text-dim">
        <span className="font-medium text-bone">Phase one is this app</span> on
        wearables you already own.
        <br />
        This device is a <span className="text-gold">concept</span> — phase
        two, after the model proves itself.
      </p>
    </div>
  );
}

function WatchSim({ playing }: { playing: HapticPattern | null }) {
  // LED animation keyframes per haptic word
  const kf: Record<HapticPattern, number[]> = {
    begin: [0, 1, 1, 0],
    drift: [0, 1, 0, 1, 0],
    save: [0, 1, 1, 0, 0.7, 0],
    logged: [0, 0.7, 0, 0.7, 0],
    down: [0, 1, 0, 0.7, 0, 0.4, 0],
  };

  return (
    <div className="relative">
      {/* haptic ripple */}
      {playing && (
        <>
          <span
            className="absolute inset-0 rounded-[44px] border border-gold/50"
            style={{ animation: "pulse-ring 1.3s ease-out infinite" }}
          />
          <span
            className="absolute inset-0 rounded-[44px] border border-gold/30"
            style={{ animation: "pulse-ring 1.3s ease-out 0.4s infinite" }}
          />
        </>
      )}

      {/* the puck — screenless, one LED arc */}
      <div
        className="relative flex h-44 w-44 items-center justify-center rounded-[44px] border border-bone/12 shadow-2xl"
        style={{
          background:
            "linear-gradient(145deg, #1c2320 0%, #0E1312 55%, #151B19 100%)",
        }}
      >
        <svg viewBox="0 0 100 100" className="h-32 w-32">
          {/* etched ring */}
          <circle
            cx="50"
            cy="50"
            r="40"
            fill="none"
            stroke="var(--color-bone)"
            strokeOpacity="0.07"
            strokeWidth="1"
          />
          {/* the single LED arc */}
          <motion.circle
            cx="50"
            cy="50"
            r="40"
            fill="none"
            stroke="var(--color-gold)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray="70 181"
            strokeDashoffset="-20"
            initial={{ opacity: 0.16 }}
            animate={
              playing
                ? { opacity: kf[playing], rotate: 360 }
                : { opacity: 0.16, rotate: 0 }
            }
            transition={
              playing
                ? { duration: 2.4, ease: "easeInOut" }
                : { duration: 0.4 }
            }
            style={{ originX: "50px", originY: "50px" }}
          />
        </svg>
        {/* no screen — just the wordmark etch */}
        <span
          className="absolute text-lg text-bone/15"
          style={{ fontFamily: "var(--font-arabic)" }}
        >
          معك
        </span>
      </div>

      <p className="mt-3 text-center font-mono text-[9px] uppercase tracking-[0.18em] text-dim-ink">
        concept visualization — no physical device exists yet
      </p>
    </div>
  );
}
