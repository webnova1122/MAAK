"use client";

import { useId } from "react";
import { cn } from "@/lib/cn";

/**
 * The day-rhythm pulse rail — maak's visual anchor. A day is a heartbeat:
 * five named points (Fajr · Study · Train · Wind-down · Sleep), a waveform
 * between them, a breathing cursor where you are right now. Gold behind the
 * cursor is lived; dim ahead is still yours to keep. A missed anchor leaves
 * a scar.
 */

export interface RailAnchor {
  key: string;
  label: string;
  min: number; // minutes after midnight
  state: "done" | "missed" | "active" | "upcoming";
}

const DAY_START = 4 * 60; // 4:00 AM
const DAY_END = 24 * 60;

export function DayRail({
  anchors,
  nowMin,
  className,
  compact = false,
}: {
  anchors: RailAnchor[];
  nowMin: number;
  className?: string;
  compact?: boolean;
}) {
  const clipId = useId();
  const W = 720;
  const H = compact ? 44 : 84;
  const midY = compact ? 22 : 40;
  const padX = 26;

  const x = (min: number) =>
    padX +
    ((Math.min(Math.max(min, DAY_START), DAY_END) - DAY_START) /
      (DAY_END - DAY_START)) *
      (W - padX * 2);

  const xNow = x(nowMin);

  // waveform: flat line with an ECG pulse at each anchor
  const bump = compact ? 7 : 12;
  let d = `M ${padX} ${midY}`;
  const sorted = [...anchors].sort((a, b) => a.min - b.min);
  for (const a of sorted) {
    const ax = x(a.min);
    d += ` L ${ax - 14} ${midY} L ${ax - 7} ${midY} L ${ax - 3} ${midY - bump} L ${ax + 3} ${midY + bump * 0.8} L ${ax + 7} ${midY} L ${ax + 14} ${midY}`;
  }
  d += ` L ${W - padX} ${midY}`;

  return (
    <div className={cn("w-full select-none", className)}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        role="img"
        aria-label="day rhythm rail"
      >
        <defs>
          <clipPath id={clipId}>
            <rect x="0" y="0" width={xNow} height={H} />
          </clipPath>
        </defs>

        {/* future — dim */}
        <path
          d={d}
          fill="none"
          stroke="var(--color-dim-ink)"
          strokeWidth="1.5"
          opacity="0.7"
        />
        {/* lived — gold */}
        <path
          d={d}
          fill="none"
          stroke="var(--color-gold)"
          strokeWidth="1.5"
          clipPath={`url(#${clipId})`}
        />

        {/* now cursor */}
        <line
          x1={xNow}
          y1={midY - (compact ? 12 : 20)}
          x2={xNow}
          y2={midY + (compact ? 12 : 20)}
          stroke="var(--color-gold)"
          strokeWidth="1"
          opacity="0.5"
        />
        <circle cx={xNow} cy={midY} r={compact ? 3 : 4} fill="var(--color-gold)">
          <animate
            attributeName="opacity"
            values="1;0.45;1"
            dur="2.4s"
            repeatCount="indefinite"
          />
        </circle>

        {/* anchors */}
        {sorted.map((a) => {
          const ax = x(a.min);
          const passed = a.min <= nowMin;
          return (
            <g key={a.key}>
              {a.state === "missed" ? (
                <g stroke="var(--color-bad-2)" strokeWidth="1.6">
                  <line x1={ax - 3.5} y1={midY - 3.5} x2={ax + 3.5} y2={midY + 3.5} />
                  <line x1={ax + 3.5} y1={midY - 3.5} x2={ax - 3.5} y2={midY + 3.5} />
                </g>
              ) : (
                <circle
                  cx={ax}
                  cy={midY}
                  r={3.4}
                  fill={
                    a.state === "done"
                      ? "var(--color-gold)"
                      : a.state === "active"
                        ? "var(--color-gold)"
                        : "var(--color-ink)"
                  }
                  stroke={passed ? "var(--color-gold)" : "var(--color-dim-ink)"}
                  strokeWidth="1.4"
                >
                  {a.state === "active" && (
                    <animate
                      attributeName="r"
                      values="3.4;5;3.4"
                      dur="2s"
                      repeatCount="indefinite"
                    />
                  )}
                </circle>
              )}
              {!compact && (
                <text
                  x={ax}
                  y={midY + 26}
                  textAnchor="middle"
                  fontSize="10"
                  fill={
                    a.state === "missed"
                      ? "var(--color-bad-2)"
                      : passed
                        ? "var(--color-bone)"
                        : "var(--color-dim)"
                  }
                  style={{ fontFamily: "var(--font-mono)", letterSpacing: "0.08em" }}
                >
                  {a.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
