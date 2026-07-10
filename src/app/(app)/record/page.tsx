"use client";

import { format } from "date-fns";
import { motion } from "framer-motion";
import { cn } from "@/lib/cn";
import {
  Button,
  Card,
  Chip,
  SectionLabel,
  Stat,
} from "@/components/ui/kit";
import { AnimatedNumber } from "@/components/app/AnimatedNumber";
import { useDay } from "@/lib/useDay";
import type { LedgerEntry, LedgerType, RankInfo } from "@/lib/commitments/types";

function ledgerTone(type: LedgerType): string {
  switch (type) {
    case "kept":
    case "task-done":
    case "debt-cleared":
    case "pledge-settled":
    case "advanced":
      return "text-vital-2";
    case "broken":
    case "pledge":
      return "text-bad-2";
    case "adopt":
    case "partner":
    case "goal":
    case "achieved":
      return "text-gold";
    default:
      return "text-bone";
  }
}

export default function Record() {
  const day = useDay();
  const {
    now,
    profile,
    rank,
    week,
    openDebts,
    openPledges,
    pendingPartner,
    advancedUnits7,
    app,
  } = day;

  if (!profile) return null;

  const ledger = [...app.ledger].slice(-50).reverse();
  const owed = openDebts.length + openPledges.length;
  const hasObligations =
    openPledges.length > 0 || pendingPartner.length > 0 || openDebts.length > 0;

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight">
          The record.
        </h1>
        <p className="mt-1 font-mono text-xs text-dim">
          it doesn&apos;t reset. it doesn&apos;t forget.
        </p>
      </div>

      {/* rank — the emblem */}
      <Card className="ink-glow flex flex-col items-center py-8">
        <RankEmblem rank={rank} />
        <p className="tnum mt-5 font-mono text-xs text-bone">
          keep-rate{" "}
          <AnimatedNumber
            value={Math.round(rank.keepRate28 * 100)}
            suffix="%"
            className="text-gold"
          />{" "}
          · 28 days
        </p>
        <p className="tnum mt-1 font-mono text-xs text-dim">{rank.next}</p>
        {(rank.openDebts > 0 || rank.openPledges > 0) && (
          <Chip tone="bad" className="mt-3">
            held down by what you owe
          </Chip>
        )}
      </Card>

      {/* this week */}
      <div>
        <SectionLabel className="mb-2">this week</SectionLabel>
        <Card className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3">
          <Stat
            label="kept"
            value={`${week.keptSessions}/${week.plannedSessions}`}
          />
          <Stat
            label="prayers"
            value={`${week.prayersKept}/${week.prayersPlanned}`}
          />
          <Stat label="advanced" value={advancedUnits7} sub="goal units · 7d" />
          <Stat label="short nights" value={week.shortNights} />
          <Stat label="owed" value={owed} sub="debts + pledges" />
        </Card>
      </div>

      {/* obligations */}
      {hasObligations && (
        <div className="space-y-3">
          <SectionLabel>obligations</SectionLabel>

          {openPledges.length > 0 && (
            <Card className="p-0">
              {openPledges.map((p) => (
                <div key={p.id} className="flex items-center gap-3 px-4 py-3">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-bad-2">
                    pledged
                  </span>
                  <span className="tnum min-w-0 flex-1 truncate font-mono text-sm text-bone">
                    {p.sar} SAR — {p.title}
                  </span>
                  <Button size="sm" onClick={() => app.settlePledge(p.id, now)}>
                    Settled
                  </Button>
                </div>
              ))}
              <p className="border-t border-bone/8 px-4 py-2.5 font-mono text-[10px] text-dim-ink">
                pledged money leaves. confirm where it went.
              </p>
            </Card>
          )}

          {pendingPartner.length > 0 && (
            <Card className="divide-y divide-bone/8 p-0">
              {pendingPartner.map((n) => (
                <div key={n.id} className="flex items-center gap-3 px-4 py-3">
                  <span className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-gold">
                    {profile.partnerName ?? "partner"}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm text-bone">
                    &ldquo;{n.text}&rdquo;
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => app.markPartnerSent(n.id, now)}
                  >
                    Sent it
                  </Button>
                </div>
              ))}
            </Card>
          )}

          {openDebts.length > 0 && (
            <Card className="divide-y divide-bone/8 p-0">
              {openDebts.map((d) => (
                <div key={d.id} className="flex items-center gap-3 px-4 py-3">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-gold">
                    owed
                  </span>
                  <span className="tnum min-w-0 flex-1 truncate font-mono text-sm text-bone">
                    {d.title} · {d.minutes}m
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => app.clearDebt(d.id, now)}
                  >
                    Paid back
                  </Button>
                </div>
              ))}
            </Card>
          )}
        </div>
      )}

      {/* the ledger */}
      <div>
        <SectionLabel className="mb-2">the ledger</SectionLabel>
        {ledger.length === 0 ? (
          <Card>
            <p className="font-mono text-xs text-dim">
              nothing on the record yet. it starts when you do.
            </p>
          </Card>
        ) : (
          <Card className="divide-y divide-bone/8 p-0">
            {ledger.map((e) => (
              <LedgerRow key={e.id} entry={e} />
            ))}
          </Card>
        )}
      </div>
    </div>
  );
}

function RankEmblem({ rank }: { rank: RankInfo }) {
  const R = 74;
  const C = 2 * Math.PI * R;
  return (
    <div className="relative" style={{ width: 180, height: 180 }}>
      <svg viewBox="0 0 180 180" className="absolute inset-0 -rotate-90">
        <circle
          cx="90"
          cy="90"
          r={R}
          fill="none"
          stroke="var(--color-ink-3)"
          strokeWidth="6"
        />
        <motion.circle
          cx="90"
          cy="90"
          r={R}
          fill="none"
          stroke="var(--color-gold)"
          strokeWidth="6"
          strokeLinecap="round"
          initial={{ strokeDasharray: `0 ${C}` }}
          animate={{
            strokeDasharray: `${C * Math.max(0.015, rank.progress)} ${C}`,
          }}
          transition={{ duration: 1.1, ease: "easeOut", delay: 0.2 }}
        />
        {/* level notches */}
        {[0, 1, 2, 3, 4].map((i) => {
          const a = (i / 5) * Math.PI * 2;
          return (
            <circle
              key={i}
              cx={90 + Math.cos(a) * R}
              cy={90 + Math.sin(a) * R}
              r="3.2"
              fill={i <= rank.level ? "var(--color-gold)" : "var(--color-ink)"}
              stroke={i <= rank.level ? "var(--color-gold)" : "var(--color-dim-ink)"}
              strokeWidth="1.4"
            />
          );
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5, type: "spring", damping: 16 }}
          className="text-4xl text-gold"
          style={{ fontFamily: "var(--font-arabic)", fontWeight: 600 }}
        >
          {rank.ar}
        </motion.span>
        <span className="mt-1 font-display text-xl font-bold tracking-tight text-bone">
          {rank.name}
        </span>
        <span className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.2em] text-dim-ink">
          rank {rank.level + 1} of 5
        </span>
      </div>
    </div>
  );
}

function LedgerRow({ entry }: { entry: LedgerEntry }) {
  const idx = entry.text.indexOf("·");
  const head = idx > -1 ? entry.text.slice(0, idx).trim() : entry.text;
  const rest = idx > -1 ? entry.text.slice(idx + 1).trim() : "";

  return (
    <div className="px-4 py-2.5">
      <p className="tnum font-mono text-[10px] text-dim-ink">
        {format(new Date(entry.at), "d MMM · h:mm a")}
      </p>
      <p className="mt-0.5 text-sm">
        <span className={cn("font-bold", ledgerTone(entry.type))}>{head}</span>
        {rest && <span className="text-bone"> · {rest}</span>}
      </p>
    </div>
  );
}
