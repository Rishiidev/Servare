"use client";
import { WifiOff } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useOnline } from "@/hooks/use-online";
import { IS_DEMO } from "@/lib/demo-mode";

/** Reassurance, not an error: offline is a normal state for a local-first app. */
export function OfflineBadge() {
  const online = useOnline();
  if (IS_DEMO) return null;
  return (
    <AnimatePresence>
      {!online && (
        <motion.div role="status" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
          className="pointer-events-none fixed inset-x-0 top-0 z-[70] flex justify-center pt-[calc(env(safe-area-inset-top)+6px)]">
          <span className="flex items-center gap-1.5 rounded-full bg-brand-ink px-3 py-1.5 text-xs font-semibold text-brand shadow-lg">
            <WifiOff className="size-3.5" />Offline · everything still works
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
