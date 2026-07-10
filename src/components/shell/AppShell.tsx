"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Fingerprint,
  Home,
  ScrollText,
  Settings,
  ShieldCheck,
  Target,
  Watch,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { buzz } from "@/lib/haptics";
import { fmtMin, minOfDay, useMounted, useNow, useSimStore } from "@/lib/time";
import { useApp } from "@/lib/store";
import { SimSheet } from "./SimSheet";

const NAV = [
  { href: "/today", label: "Today", icon: Home },
  { href: "/goals", label: "Goals", icon: Target },
  { href: "/record", label: "Record", icon: ScrollText },
  { href: "/patterns", label: "Patterns", icon: Fingerprint },
  { href: "/watch", label: "Watch", icon: Watch },
];

const NAV_SECONDARY = [{ href: "/data", label: "Data", icon: ShieldCheck }];

function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-baseline gap-2", className)}>
      <span className="font-display text-xl font-bold tracking-tight text-bone">
        maak
      </span>
      <span
        className="text-sm text-gold"
        style={{ fontFamily: "var(--font-arabic)" }}
      >
        معك
      </span>
    </span>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const mounted = useMounted();
  const now = useNow();
  const offsetMs = useSimStore((s) => s.offsetMs);
  const [simOpen, setSimOpen] = useState(false);
  const { hydrated, profile, hydrate } = useApp();

  useEffect(() => {
    if (!hydrated) void hydrate();
  }, [hydrated, hydrate]);

  useEffect(() => {
    if (hydrated && !profile) router.replace("/");
  }, [hydrated, profile, router]);

  if (!mounted || !hydrated || !profile) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Wordmark className="animate-breathe" />
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh">
      {/* desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-56 flex-col border-r border-bone/8 bg-ink px-4 py-6 md:flex">
        <Link href="/today">
          <Wordmark />
        </Link>
        <nav className="mt-10 flex flex-col gap-1">
          {NAV.map((n) => {
            const active = pathname.startsWith(n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
                  active
                    ? "bg-bone/6 font-medium text-gold"
                    : "text-dim hover:bg-bone/4 hover:text-bone",
                )}
              >
                <n.icon size={17} strokeWidth={active ? 2.2 : 1.8} />
                {n.label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto flex flex-col gap-1">
          {NAV_SECONDARY.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
                pathname.startsWith(n.href)
                  ? "bg-bone/6 text-gold"
                  : "text-dim hover:bg-bone/4 hover:text-bone",
              )}
            >
              <n.icon size={17} strokeWidth={1.8} />
              {n.label}
            </Link>
          ))}
          <Link
            href="/settings"
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
              pathname.startsWith("/settings")
                ? "bg-bone/6 text-gold"
                : "text-dim hover:bg-bone/4 hover:text-bone",
            )}
          >
            <Settings size={17} strokeWidth={1.8} />
            Settings
          </Link>
          <SimPill onClick={() => setSimOpen(true)} nowMin={minOfDay(now)} live={offsetMs === 0} />
        </div>
      </aside>

      {/* mobile header */}
      <header className="fixed inset-x-0 top-0 z-30 flex items-center justify-between border-b border-bone/8 bg-ink/90 px-4 py-3 backdrop-blur-md md:hidden">
        <Link href="/today">
          <Wordmark />
        </Link>
        <div className="flex items-center gap-2">
          <SimPill onClick={() => setSimOpen(true)} nowMin={minOfDay(now)} live={offsetMs === 0} />
          <Link
            href="/settings"
            className={cn(
              "rounded-lg p-2",
              pathname.startsWith("/settings") ? "text-gold" : "text-dim",
            )}
            aria-label="settings"
          >
            <Settings size={18} strokeWidth={1.8} />
          </Link>
        </div>
      </header>

      {/* content — pages arrive, they don't just appear */}
      <main className="min-w-0 flex-1 px-4 pb-28 pt-20 md:ml-56 md:px-10 md:pb-16 md:pt-10">
        <motion.div
          key={pathname}
          initial={{ opacity: 0, y: 14, scale: 0.995 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: "spring", damping: 26, stiffness: 300 }}
        >
          {children}
        </motion.div>
      </main>

      {/* mobile bottom tabs */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-bone/8 bg-ink/95 backdrop-blur-md md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="mx-auto flex max-w-md items-center justify-around py-2">
          {NAV.map((n) => {
            const active = pathname.startsWith(n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                onClick={() => buzz(6)}
                className={cn(
                  "relative flex flex-col items-center gap-1 rounded-xl px-3 py-1",
                  active ? "text-gold" : "text-dim",
                )}
              >
                {active && (
                  <motion.span
                    layoutId="tab-pill"
                    transition={{ type: "spring", damping: 24, stiffness: 400 }}
                    className="absolute inset-0 -z-10 rounded-xl bg-gold/10"
                  />
                )}
                <n.icon size={20} strokeWidth={active ? 2.2 : 1.7} />
                <span className="font-mono text-[9px] uppercase tracking-wider">
                  {n.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>

      <SimSheet open={simOpen} onClose={() => setSimOpen(false)} />
    </div>
  );
}

function SimPill({
  onClick,
  nowMin,
  live,
}: {
  onClick: () => void;
  nowMin: number;
  live: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-2 rounded-full border border-bone/12 px-3 py-1.5 transition-colors hover:border-gold/50"
      aria-label="open simulated-day controls"
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          live ? "bg-vital-2" : "bg-gold animate-breathe",
        )}
      />
      <span className="tnum font-mono text-xs text-bone">{fmtMin(nowMin)}</span>
      <span className="font-mono text-[9px] uppercase tracking-wider text-dim">
        sim
      </span>
    </button>
  );
}
