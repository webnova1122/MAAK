"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useApp } from "@/lib/store";
import { useMounted } from "@/lib/time";
import { Button } from "@/components/ui/kit";

export default function Welcome() {
  const router = useRouter();
  const mounted = useMounted();
  const { hydrated, profile, hydrate } = useApp();

  useEffect(() => {
    if (!hydrated) void hydrate();
  }, [hydrated, hydrate]);

  useEffect(() => {
    if (hydrated && profile) router.replace("/today");
  }, [hydrated, profile, router]);

  if (!mounted || !hydrated || profile) {
    return <div className="min-h-dvh bg-ink" />;
  }

  return (
    <div className="ink-glow flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7 }}
      >
        <div
          className="text-6xl text-gold md:text-7xl"
          style={{ fontFamily: "var(--font-arabic)", fontWeight: 600 }}
        >
          معك
        </div>
        <h1 className="mt-4 font-display text-4xl font-bold tracking-tight md:text-5xl">
          maak
        </h1>
        <p className="mx-auto mt-6 max-w-md text-lg leading-relaxed text-bone">
          You commit. It watches. Breaking your word gets expensive.
        </p>

        <div className="mt-10">
          <Button size="lg" onClick={() => router.push("/onboarding")}>
            Set me up — under a minute
          </Button>
        </div>

        <p className="mt-12 font-mono text-[11px] uppercase tracking-[0.14em] text-dim-ink">
          phase one · app + wearables you own
          <br />
          watch · concept · phase two
        </p>
      </motion.div>
    </div>
  );
}
