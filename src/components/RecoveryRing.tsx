"use client";

import { cn } from "@/lib/cn";

export function recoveryTone(recovery: number): "bad" | "gold" | "vital" {
  if (recovery < 40) return "bad";
  if (recovery < 67) return "gold";
  return "vital";
}

const STROKE: Record<string, string> = {
  bad: "var(--color-bad-2)",
  gold: "var(--color-gold)",
  vital: "var(--color-vital-2)",
};

export function RecoveryRing({
  recovery,
  size = 76,
  className,
  label = "recovery",
}: {
  recovery: number;
  size?: number;
  className?: string;
  label?: string;
}) {
  const tone = recoveryTone(recovery);
  const r = size / 2 - 5;
  const c = 2 * Math.PI * r;
  const filled = (recovery / 100) * c;

  return (
    <div
      className={cn("relative shrink-0", className)}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--color-ink-3)"
          strokeWidth="5"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={STROKE[tone]}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={`${filled} ${c - filled}`}
          style={{ transition: "stroke-dasharray 0.9s ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="tnum font-mono text-lg leading-none text-bone">
          {recovery}
        </span>
        <span className="mt-0.5 font-mono text-[8px] uppercase tracking-wider text-dim">
          {label}
        </span>
      </div>
    </div>
  );
}
