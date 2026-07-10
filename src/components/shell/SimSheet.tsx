"use client";

import { AnimatePresence, motion } from "framer-motion";
import { RotateCcw, X } from "lucide-react";
import { Button, SectionLabel } from "@/components/ui/kit";
import { fmtMin, minOfDay, simNow, useSimStore } from "@/lib/time";
import { prayerTimesFor } from "@/lib/prayer";

/**
 * The simulated-day scrubber. This exists because no real sources are
 * connected yet — drag through the day and watch maak react. It is labeled
 * for what it is; when real data flows, it disappears.
 */
export function SimSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { offsetMs, jumpToMin, reset } = useSimStore();
  const now = simNow(offsetMs);
  const nowMin = minOfDay(now);
  const p = prayerTimesFor(now);

  const jumps = [
    { label: "Fajr", min: p.fajr + 15 },
    { label: "Deep work", min: 9 * 60 + 20 },
    { label: "Dhuhr", min: p.dhuhr + 12 },
    { label: "The sync", min: 15 * 60 + 20 },
    { label: "The miss", min: 16 * 60 + 55 },
    { label: "Evening", min: 21 * 60 + 10 },
  ];

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-ink/70 backdrop-blur-sm"
          />
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            className="fixed inset-x-0 bottom-0 z-50 mx-auto max-w-xl rounded-t-3xl border border-b-0 border-bone/10 bg-ink-2 p-5 pb-8"
          >
            <div className="flex items-start justify-between">
              <div>
                <SectionLabel>simulated day</SectionLabel>
                <p className="mt-1 max-w-sm text-sm text-dim">
                  No real sources are connected yet, so time is yours to move.
                  Scrub the day and watch maak react. This control goes away
                  the moment real data flows.
                </p>
              </div>
              <button
                onClick={onClose}
                className="rounded-lg p-1.5 text-dim hover:bg-bone/5 hover:text-bone"
                aria-label="close"
              >
                <X size={18} />
              </button>
            </div>

            <div className="tnum mt-5 text-center font-mono text-3xl text-gold">
              {fmtMin(nowMin)}
            </div>

            <input
              type="range"
              min={4 * 60}
              max={23 * 60 + 59}
              step={5}
              value={Math.min(Math.max(nowMin, 4 * 60), 23 * 60 + 59)}
              onChange={(e) => jumpToMin(Number(e.target.value))}
              className="mt-4 w-full accent-[#E6A93C]"
              aria-label="scrub time of day"
            />

            <div className="mt-4 flex flex-wrap gap-2">
              {jumps.map((j) => (
                <button
                  key={j.label}
                  onClick={() => jumpToMin(j.min)}
                  className="rounded-full border border-bone/12 px-3 py-1 font-mono text-[11px] text-dim transition-colors hover:border-gold/60 hover:text-gold"
                >
                  {j.label}
                </button>
              ))}
              <Button
                variant="outline"
                size="sm"
                onClick={() => reset()}
                className="ml-auto rounded-full"
              >
                <RotateCcw size={13} /> real time
              </Button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
