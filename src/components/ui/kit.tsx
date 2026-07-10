"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/cn";
import { buzz } from "@/lib/haptics";
import type { Confidence } from "@/lib/types";

/** maak UI kit — hand-rolled, brand-exact. */

export function Card({
  className,
  children,
  onClick,
}: {
  className?: string;
  children: React.ReactNode;
  onClick?: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className={cn(
        "rounded-2xl border border-bone/8 bg-ink-2 p-4",
        onClick && "cursor-pointer transition-colors hover:border-bone/15",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function SectionLabel({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "font-mono text-[11px] uppercase tracking-[0.16em] text-dim",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function Button({
  children,
  onClick,
  variant = "gold",
  size = "md",
  className,
  disabled,
  type,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: "gold" | "ghost" | "outline" | "danger";
  size?: "sm" | "md" | "lg";
  className?: string;
  disabled?: boolean;
  type?: "button" | "submit";
}) {
  return (
    <motion.button
      whileTap={{ scale: 0.94 }}
      transition={{ type: "spring", damping: 20, stiffness: 500 }}
      type={type ?? "button"}
      onClick={() => {
        buzz(8);
        onClick?.();
      }}
      disabled={disabled}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-colors disabled:opacity-40 disabled:pointer-events-none",
        size === "sm" && "h-8 px-3 text-[13px]",
        size === "md" && "h-10 px-4 text-sm",
        size === "lg" && "h-12 px-6 text-base",
        variant === "gold" &&
          "bg-gold text-ink hover:bg-gold-deep font-semibold",
        variant === "ghost" && "text-dim hover:text-bone hover:bg-bone/5",
        variant === "outline" &&
          "border border-bone/15 text-bone hover:border-gold/60 hover:text-gold",
        variant === "danger" &&
          "border border-bad-2/40 text-bad-2 hover:bg-bad/15",
        className,
      )}
    >
      {children}
    </motion.button>
  );
}

/**
 * Confidence chip — the app-wide legend. Solid ring = confirmed evidence,
 * dashed ring = inferred. Never rendered interchangeably.
 */
export function ConfidenceChip({
  confidence,
  className,
}: {
  confidence: Confidence;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider",
        confidence === "confirmed"
          ? "border-vital-2/50 text-vital-2"
          : "border-dashed border-dim/60 text-dim",
        className,
      )}
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          confidence === "confirmed" ? "bg-vital-2" : "border border-dim bg-transparent",
        )}
      />
      {confidence}
    </span>
  );
}

export function Chip({
  children,
  tone = "dim",
  className,
}: {
  children: React.ReactNode;
  tone?: "dim" | "gold" | "vital" | "bad" | "bone";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider",
        tone === "dim" && "border-bone/12 text-dim",
        tone === "gold" && "border-gold/50 text-gold",
        tone === "vital" && "border-vital-2/50 text-vital-2",
        tone === "bad" && "border-bad-2/50 text-bad-2",
        tone === "bone" && "border-ink/20 text-dim-ink",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Progress({
  value,
  max = 1,
  tone = "gold",
  className,
}: {
  value: number;
  max?: number;
  tone?: "gold" | "vital" | "bad";
  className?: string;
}) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  return (
    <div className={cn("h-1.5 w-full rounded-full bg-bone/8", className)}>
      <div
        className={cn(
          "h-full rounded-full transition-all duration-700",
          tone === "gold" && "bg-gold",
          tone === "vital" && "bg-vital-2",
          tone === "bad" && "bg-bad-2",
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function Stat({
  label,
  value,
  sub,
  className,
}: {
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("min-w-0", className)}>
      <SectionLabel>{label}</SectionLabel>
      <div className="tnum mt-1 font-mono text-xl text-bone">{value}</div>
      {sub && <div className="mt-0.5 text-xs text-dim">{sub}</div>}
    </div>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-6 w-11 shrink-0 rounded-full border transition-colors",
        checked ? "border-gold bg-gold/25" : "border-bone/15 bg-bone/5",
      )}
    >
      <span
        className={cn(
          "absolute top-0.5 h-4.5 w-4.5 rounded-full transition-all",
          checked ? "left-[22px] bg-gold" : "left-0.5 bg-dim",
        )}
        style={{ height: 18, width: 18 }}
      />
    </button>
  );
}

export function Divider({ className }: { className?: string }) {
  return <div className={cn("h-px w-full bg-bone/8", className)} />;
}
