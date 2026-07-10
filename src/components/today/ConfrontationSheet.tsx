"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Sheet } from "@/components/app/Sheet";
import { Button, SectionLabel } from "@/components/ui/kit";
import { buzz } from "@/lib/haptics";
import { useApp } from "@/lib/store";
import type { DayInstance } from "@/lib/useDay";

/**
 * The confrontation — a break takes the screen. Evidence lands line by
 * line; three exits, each with its cost written on it.
 */
export function ConfrontationSheet({
  inst,
  open,
  onClose,
  now,
  partnerName,
}: {
  inst: DayInstance | null;
  open: boolean;
  onClose: () => void;
  now: Date;
  partnerName?: string;
}) {
  const { resolveMiss } = useApp();
  const [excusing, setExcusing] = useState(false);
  const [excuse, setExcuse] = useState("");

  if (!inst) return null;

  const debtMin =
    inst.endMin !== undefined && inst.startMin !== undefined
      ? Math.round((inst.endMin - inst.startMin) * (inst.escalate ? 4 / 3 : 1))
      : 45;

  const done = (fn: () => Promise<void>) => {
    buzz([80, 60, 80]);
    void fn().then(onClose);
  };

  return (
    <Sheet open={open} onClose={onClose} tone="bad" tall>
      <div className="space-y-5 pt-2">
        <div>
          <SectionLabel className="text-bad-2">broken — answer for it</SectionLabel>
          <h2 className="mt-1.5 font-display text-3xl font-bold tracking-tight">
            {inst.title}
          </h2>
        </div>

        <div className="tnum space-y-2 border-l-2 border-bad-2/40 pl-4 font-mono text-[13px] text-bone">
          {inst.evidence.map((e, i) => (
            <motion.p
              key={e}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.25 + i * 0.3 }}
            >
              {e}
            </motion.p>
          ))}
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 + inst.evidence.length * 0.3 }}
            className="text-[11px] text-dim"
          >
            inferred, not certain — that&apos;s why you get the last word
          </motion.p>
        </div>

        {!excusing ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 + inst.evidence.length * 0.3 }}
            className="space-y-2.5"
          >
            <Button
              size="lg"
              variant="outline"
              className="w-full justify-between px-5"
              onClick={() => setExcusing(true)}
            >
              <span>Excuse</span>
              <span className="font-mono text-[10px] uppercase tracking-wider text-dim">
                logged word for word
              </span>
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="w-full justify-between border-gold/40 px-5 text-gold"
              onClick={() => done(() => resolveMiss(inst, "debt", now))}
            >
              <span>Take the debt</span>
              <span className="tnum font-mono text-[10px] uppercase tracking-wider">
                +{debtMin}m owed
              </span>
            </Button>
            <Button
              size="lg"
              variant="danger"
              className="w-full justify-between px-5"
              onClick={() => done(() => resolveMiss(inst, "accepted", now))}
            >
              <span>Accept the break</span>
              <span className="tnum font-mono text-[10px] uppercase tracking-wider">
                {inst.stakeSar ? `−${inst.stakeSar} SAR` : "on the record"}
                {inst.partnerFlag && partnerName ? ` · ${partnerName} finds out` : ""}
              </span>
            </Button>
          </motion.div>
        ) : (
          <div className="space-y-2.5">
            <input
              autoFocus
              value={excuse}
              onChange={(e) => setExcuse(e.target.value)}
              placeholder="the reason — it goes on the record"
              className="w-full rounded-xl border border-bone/12 bg-ink px-4 py-3.5 text-[15px] text-bone outline-none placeholder:text-dim-ink focus:border-gold/60"
            />
            <div className="flex gap-2">
              <Button
                size="lg"
                className="flex-1"
                disabled={!excuse.trim()}
                onClick={() =>
                  done(() => resolveMiss(inst, "excused", now, excuse.trim()))
                }
              >
                Log it
              </Button>
              <Button size="lg" variant="ghost" onClick={() => setExcusing(false)}>
                back
              </Button>
            </div>
          </div>
        )}
      </div>
    </Sheet>
  );
}
