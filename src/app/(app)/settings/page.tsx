"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, Chip, SectionLabel, Toggle } from "@/components/ui/kit";
import { fmtMin } from "@/lib/time";
import { repoInfo, useApp } from "@/lib/store";

const WAKE_OPTIONS = Array.from({ length: 13 }, (_, i) => 4 * 60 + 30 + i * 15);
const SLEEP_OPTIONS = Array.from({ length: 15 }, (_, i) => (21 * 60 + i * 15) % (24 * 60));

export default function SettingsPage() {
  const router = useRouter();
  const { profile, updateProfile, resetAll } = useApp();
  const [confirmReset, setConfirmReset] = useState(false);
  const repo = repoInfo();

  if (!profile) return null;

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <h1 className="font-display text-3xl font-bold tracking-tight">
        Settings.
      </h1>

      <div>
        <SectionLabel className="mb-2">you</SectionLabel>
        <Card className="space-y-4">
          <div>
            <SectionLabel>name</SectionLabel>
            <input
              value={profile.name}
              onChange={(e) => updateProfile({ name: e.target.value })}
              className="mt-2 w-full rounded-xl border border-bone/12 bg-ink px-4 py-2.5 text-sm text-bone outline-none focus:border-gold/60"
            />
          </div>
          <div>
            <SectionLabel>accountability partner</SectionLabel>
            <input
              value={profile.partnerName ?? ""}
              onChange={(e) =>
                updateProfile({ partnerName: e.target.value || undefined })
              }
              placeholder="a name — staked breaks draft them a message"
              className="mt-2 w-full rounded-xl border border-bone/12 bg-ink px-4 py-2.5 text-sm text-bone outline-none placeholder:text-dim-ink focus:border-gold/60"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <SectionLabel>wake</SectionLabel>
              <select
                value={profile.wakeMin}
                onChange={(e) => updateProfile({ wakeMin: Number(e.target.value) })}
                className="tnum mt-2 w-full rounded-xl border border-bone/12 bg-ink px-3 py-2.5 font-mono text-sm outline-none focus:border-gold/60"
              >
                {WAKE_OPTIONS.map((m) => (
                  <option key={m} value={m}>
                    {fmtMin(m)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <SectionLabel>lights out</SectionLabel>
              <select
                value={profile.sleepMin}
                onChange={(e) => updateProfile({ sleepMin: Number(e.target.value) })}
                className="tnum mt-2 w-full rounded-xl border border-bone/12 bg-ink px-3 py-2.5 font-mono text-sm outline-none focus:border-gold/60"
              >
                {SLEEP_OPTIONS.map((m) => (
                  <option key={m} value={m}>
                    {fmtMin(m)}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm">Prayer anchors</div>
              <div className="mt-0.5 text-xs text-dim">
                Umm al-Qura · Riyadh
              </div>
            </div>
            <Toggle
              checked={profile.prayersEnabled}
              onChange={(v) => updateProfile({ prayersEnabled: v })}
              label="prayer anchors"
            />
          </div>
        </Card>
      </div>

      <div>
        <SectionLabel className="mb-2">where your data lives</SectionLabel>
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium">{repo.label}</div>
              <div className="mt-0.5 text-xs text-dim">
                {repo.cloud
                  ? "Supabase Postgres · row-level security"
                  : "localStorage on this device — nothing leaves it"}
              </div>
            </div>
            <Chip tone={repo.cloud ? "vital" : "dim"}>
              {repo.cloud ? "cloud" : "this device"}
            </Chip>
          </div>
          {!repo.cloud && (
            <p className="mt-3 border-t border-bone/8 pt-3 text-xs leading-relaxed text-dim-ink">
              To go cloud: run{" "}
              <span className="font-mono">
                supabase/migrations/0001_state.sql
              </span>{" "}
              (table <span className="font-mono">maak_state</span>), set two
              env vars. Same interface — see README.
            </p>
          )}
        </Card>
      </div>

      <div>
        <SectionLabel className="mb-2">danger</SectionLabel>
        <Card className="flex items-center justify-between">
          <div>
            <div className="text-sm">Reset everything</div>
            <div className="mt-0.5 text-xs text-dim">
              profile, commitments, the record — gone
            </div>
          </div>
          <Button
            variant="danger"
            size="sm"
            onClick={async () => {
              if (!confirmReset) {
                setConfirmReset(true);
                setTimeout(() => setConfirmReset(false), 3000);
                return;
              }
              await resetAll();
              router.replace("/");
            }}
          >
            {confirmReset ? "tap again — sure?" : "Reset"}
          </Button>
        </Card>
      </div>

      <p className="pt-2 text-center font-mono text-[10px] uppercase tracking-[0.16em] text-dim-ink">
        maak معك · phase one · built in Riyadh
      </p>
    </div>
  );
}
