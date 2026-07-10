"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { Button, Card, SectionLabel, Toggle } from "@/components/ui/kit";
import { TimeScroller } from "@/components/app/pickers";
import { useApp } from "@/lib/store";
import { uid } from "@/lib/rng";
import { fmtDate, fmtMin } from "@/lib/time";
import type { Profile } from "@/lib/types";
import type { Commitment } from "@/lib/commitments/types";

/**
 * Onboarding — two steps, under a minute. You declare; maak witnesses.
 * Everything after this is passive: it learns the rest by watching.
 */

interface Template {
  key: string;
  title: string;
  days: number[];
  daysLabel: string;
  startMin: number;
  durationMin: number;
  verify: Commitment["verify"];
  defaultOn: boolean;
  stakeSar?: number;
}

const TEMPLATES: Template[] = [
  {
    key: "deepwork",
    title: "Deep work",
    days: [0, 1, 2, 3, 4, 6],
    daysLabel: "daily · Fri off",
    startMin: 5 * 60 + 50,
    durationMin: 60,
    verify: "stillness",
    defaultOn: true,
  },
  {
    key: "gym",
    title: "Gym",
    days: [0, 2, 4, 6],
    daysLabel: "Sun · Tue · Thu · Sat",
    startMin: 17 * 60,
    durationMin: 60,
    verify: "motion",
    defaultOn: true,
    stakeSar: 50,
  },
];

export default function Onboarding() {
  const router = useRouter();
  const { completeOnboarding } = useApp();

  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [wakeMin, setWakeMin] = useState(5 * 60 + 15);
  const [sleepMin, setSleepMin] = useState(22 * 60 + 45);
  const [prayers, setPrayers] = useState(true);
  const [partner, setPartner] = useState("");
  const [on, setOn] = useState<Set<string>>(
    new Set(TEMPLATES.filter((t) => t.defaultOn).map((t) => t.key)),
  );
  const [stakes, setStakes] = useState<Set<string>>(new Set(["gym"]));
  const [custom, setCustom] = useState("");
  const [customDays, setCustomDays] = useState<Set<number>>(new Set());
  const [customTime, setCustomTime] = useState(19 * 60 + 45);
  const [task, setTask] = useState("");
  const [saving, setSaving] = useState(false);

  const customValid = custom.trim().length > 0 && customDays.size > 0;

  const flip = (set: Set<string>, k: string, setter: (s: Set<string>) => void) => {
    const next = new Set(set);
    if (next.has(k)) next.delete(k);
    else next.add(k);
    setter(next);
  };

  async function finish() {
    setSaving(true);
    const now = new Date();
    const profile: Profile = {
      name: name.trim() || "you",
      wakeMin,
      sleepMin,
      prayersEnabled: prayers,
      partnerName: partner.trim() || undefined,
      city: "riyadh",
      onboardedAt: now.toISOString(),
    };
    const commitments: Commitment[] = TEMPLATES.filter((t) => on.has(t.key)).map(
      (t) => ({
        id: uid("declared-"),
        title: t.title,
        source: "declared",
        days: t.days,
        startMin: t.startMin,
        durationMin: t.durationMin,
        verify: t.verify,
        stakeSar: stakes.has(t.key) ? t.stakeSar : undefined,
        partnerFlag: stakes.has(t.key) && Boolean(partner.trim()),
        escalate: true,
        createdAt: now.toISOString(),
      }),
    );
    if (customValid) {
      // fully user-declared: title, days, time — maak invents nothing
      commitments.push({
        id: uid("declared-"),
        title: custom.trim(),
        source: "declared",
        days: [...customDays].sort(),
        startMin: customTime,
        durationMin: 45,
        verify: "manual",
        escalate: true,
        createdAt: now.toISOString(),
      });
    }
    if (task.trim()) {
      commitments.push({
        id: uid("task-"),
        title: task.trim(),
        source: "declared",
        dueDate: fmtDate(now),
        verify: "manual",
        createdAt: now.toISOString(),
      });
    }
    await completeOnboarding(profile, commitments);
    router.push("/today");
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col px-5 py-8">
      <div className="flex items-center gap-2">
        {[0, 1].map((i) => (
          <div
            key={i}
            className={`h-1 flex-1 rounded-full transition-colors ${
              i <= step ? "bg-gold" : "bg-bone/10"
            }`}
          />
        ))}
      </div>
      <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-dim-ink">
        step {step + 1} of 2 · then maak watches, you live
      </p>

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          transition={{ duration: 0.25 }}
          className="mt-8 flex-1"
        >
          {step === 0 && (
            <div>
              <h1 className="font-display text-3xl font-bold tracking-tight">
                The frame.
              </h1>
              <div className="mt-8 space-y-5">
                <div>
                  <SectionLabel>your name</SectionLabel>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="what should the record call you"
                    className="mt-2 w-full rounded-xl border border-bone/12 bg-ink-2 px-4 py-3 text-bone outline-none transition-colors placeholder:text-dim-ink focus:border-gold/60"
                  />
                </div>

                <TimeScroller
                  label="wake"
                  value={wakeMin}
                  onChange={setWakeMin}
                  fromMin={4 * 60 + 30}
                  toMin={7 * 60 + 30}
                  step={15}
                />
                <TimeScroller
                  label="lights out"
                  value={sleepMin}
                  onChange={setSleepMin}
                  fromMin={21 * 60}
                  toMin={23 * 60 + 45}
                  step={15}
                />
                <Card className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-medium">Prayers as commitments</div>
                    <div className="mt-0.5 text-xs text-dim">
                      auto-detected from wrist motion · Umm al-Qura, Riyadh
                    </div>
                  </div>
                  <Toggle checked={prayers} onChange={setPrayers} label="prayers" />
                </Card>

                <div>
                  <SectionLabel>accountability partner — optional</SectionLabel>
                  <input
                    value={partner}
                    onChange={(e) => setPartner(e.target.value)}
                    placeholder="a name. breaking a staked commitment drafts them a message."
                    className="mt-2 w-full rounded-xl border border-bone/12 bg-ink-2 px-4 py-3 text-sm text-bone outline-none placeholder:text-dim-ink focus:border-gold/60"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 1 && (
            <div>
              <h1 className="font-display text-3xl font-bold tracking-tight">
                What do you commit to?
              </h1>
              <p className="mt-2 text-sm text-dim">
                Yours to edit anytime — edits go on the record. maak proposes
                more once it sees your rhythm.
              </p>

              <div className="mt-6 space-y-3">
                {TEMPLATES.map((t) => {
                  const active = on.has(t.key);
                  return (
                    <button
                      key={t.key}
                      onClick={() => flip(on, t.key, setOn)}
                      className={`w-full rounded-2xl border p-4 text-left transition-all ${
                        active
                          ? "border-gold/60 bg-gold/8"
                          : "border-bone/10 bg-ink-2 hover:border-bone/20"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-display text-lg font-semibold">
                          {t.title}
                        </span>
                        <span
                          className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                            active ? "border-gold bg-gold text-ink" : "border-bone/20"
                          }`}
                        >
                          {active && <Check size={12} strokeWidth={3} />}
                        </span>
                      </div>
                      <p className="tnum mt-1 font-mono text-[11px] text-dim">
                        {t.daysLabel} · {fmtMin(t.startMin)} · {t.durationMin}m ·
                        verified by {t.verify === "motion" ? "wrist + location" : "stillness"}
                      </p>
                      {t.stakeSar && active && (
                        <div
                          className="mt-2 flex items-center gap-2"
                          onClick={(e) => {
                            e.stopPropagation();
                            flip(stakes, t.key, setStakes);
                          }}
                        >
                          <span
                            className={`h-3.5 w-3.5 rounded border ${
                              stakes.has(t.key)
                                ? "border-gold bg-gold"
                                : "border-bone/25"
                            }`}
                          />
                          <span className="font-mono text-[11px] text-dim">
                            stake {t.stakeSar} SAR on it
                            {partner.trim() ? ` · ${partner.trim()} finds out` : ""}
                          </span>
                        </div>
                      )}
                    </button>
                  );
                })}

                <div
                  className={`rounded-2xl border border-dashed p-4 transition-colors ${
                    custom.trim() ? "border-gold/50" : "border-bone/15"
                  }`}
                >
                  <input
                    value={custom}
                    onChange={(e) => setCustom(e.target.value)}
                    placeholder="your own — e.g. “Quran memorization”"
                    className="w-full bg-transparent text-sm text-bone outline-none placeholder:text-dim-ink"
                  />
                  {custom.trim() && (
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d, i) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => {
                            const next = new Set(customDays);
                            if (next.has(i)) next.delete(i);
                            else next.add(i);
                            setCustomDays(next);
                          }}
                          className={`rounded-full border px-2.5 py-1 font-mono text-[10px] transition-colors ${
                            customDays.has(i)
                              ? "border-gold bg-gold/15 text-gold"
                              : "border-bone/15 text-dim"
                          }`}
                        >
                          {d}
                        </button>
                      ))}
                      <div className="w-full">
                        <TimeScroller
                          value={customTime}
                          onChange={setCustomTime}
                          fromMin={5 * 60}
                          toMin={22 * 60 + 30}
                          step={30}
                        />
                      </div>
                      {!customValid && (
                        <span className="w-full font-mono text-[10px] text-dim-ink">
                          pick the days — your schedule, not maak&apos;s
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <input
                  value={task}
                  onChange={(e) => setTask(e.target.value)}
                  placeholder="one thing due today — e.g. “Send deck v2 to Dani”"
                  className="w-full rounded-2xl border border-bone/12 bg-ink-2 px-4 py-3.5 text-sm text-bone outline-none placeholder:text-dim-ink focus:border-gold/60"
                />
              </div>

              <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.14em] leading-relaxed text-dim-ink">
                verification is passive — location, motion, meeting bot ·
                simulated until real sources connect · inferred is always
                marked · goals live in the Goals tab — set one after
              </p>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      <div className="mt-8 flex items-center justify-between">
        {step > 0 ? (
          <Button variant="ghost" onClick={() => setStep(0)}>
            <ArrowLeft size={16} /> back
          </Button>
        ) : (
          <span />
        )}
        {step === 0 ? (
          <Button onClick={() => setStep(1)}>
            next <ArrowRight size={16} />
          </Button>
        ) : (
          <Button
            size="lg"
            onClick={finish}
            disabled={
              saving ||
              (on.size === 0 && !customValid && !task.trim()) ||
              (custom.trim().length > 0 && !customValid)
            }
          >
            {saving ? "signing…" : "Commit"}
          </Button>
        )}
      </div>
    </div>
  );
}
