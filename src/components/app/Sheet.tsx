"use client";

import { AnimatePresence, motion, useDragControls } from "framer-motion";
import { cn } from "@/lib/cn";

/**
 * The bottom sheet — how maak talks. Springs up, drags down to dismiss.
 * Everything that used to be an inline form lives in one of these now.
 */
export function Sheet({
  open,
  onClose,
  children,
  tall = false,
  tone = "ink",
}: {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  tall?: boolean;
  tone?: "ink" | "bad";
}) {
  const controls = useDragControls();

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-ink/75 backdrop-blur-[3px]"
          />
          <motion.div
            drag="y"
            dragControls={controls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 90 || info.velocity.y > 500) onClose();
            }}
            initial={{ y: "104%" }}
            animate={{ y: 0 }}
            exit={{ y: "104%" }}
            transition={{ type: "spring", damping: 32, stiffness: 340 }}
            className={cn(
              "fixed inset-x-0 bottom-0 z-50 mx-auto max-w-xl rounded-t-[28px] border border-b-0 px-5 pb-8 pt-2",
              tone === "ink" && "border-bone/12 bg-ink-2",
              tone === "bad" &&
                "border-bad-2/30 bg-gradient-to-b from-[#1d1210] to-ink-2",
              tall && "max-h-[88dvh] overflow-y-auto",
            )}
            style={{ paddingBottom: "max(2rem, env(safe-area-inset-bottom))" }}
          >
            {/* drag handle */}
            <div
              className="flex cursor-grab justify-center py-2 active:cursor-grabbing"
              onPointerDown={(e) => controls.start(e)}
              style={{ touchAction: "none" }}
            >
              <span className="h-1 w-10 rounded-full bg-bone/20" />
            </div>
            {children}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
