"use client";

import { useEffect, useRef } from "react";
import {
  animate,
  motion,
  useMotionValue,
  useTransform,
} from "framer-motion";

/** numbers that arrive, instead of sitting there */
export function AnimatedNumber({
  value,
  className,
  suffix = "",
}: {
  value: number;
  className?: string;
  suffix?: string;
}) {
  const mv = useMotionValue(0);
  const text = useTransform(mv, (v) => `${Math.round(v)}${suffix}`);
  const first = useRef(true);

  useEffect(() => {
    const controls = animate(mv, value, {
      duration: first.current ? 0.9 : 0.45,
      ease: "easeOut",
    });
    first.current = false;
    return controls.stop;
  }, [value, mv]);

  return <motion.span className={className}>{text}</motion.span>;
}
