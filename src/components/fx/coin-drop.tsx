"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";

/** Signature moment: coins fall into a wobbling piggy bank after you stash money. */
export function CoinDropHost() {
  const [run, setRun] = useState<{ id: number; n: number } | null>(null);

  useEffect(() => {
    const onCoins = (e: Event) => {
      const amount = (e as CustomEvent<{ amount: number }>).detail?.amount ?? 0;
      const n = Math.max(3, Math.min(9, Math.round(Math.log10(Math.max(amount, 100) / 100) * 2.5) + 3));
      const id = Date.now();
      setRun({ id, n });
      setTimeout(() => setRun((r) => (r?.id === id ? null : r)), 1900 + n * 40);
    };
    window.addEventListener("servare:coins", onCoins);
    return () => window.removeEventListener("servare:coins", onCoins);
  }, []);

  return (
    <AnimatePresence>
      {run && (
        <motion.div key={run.id} aria-hidden className="pointer-events-none fixed inset-x-0 bottom-28 z-[150] grid place-items-center"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, y: 12 }} transition={{ duration: 0.25 }}>
          <div className="relative h-[200px] w-[160px]">
            {Array.from({ length: run.n }, (_, i) => (
              <motion.span key={i} className="absolute top-0 grid size-7 place-items-center rounded-full border border-amber-600/30 bg-gradient-to-br from-amber-200 to-amber-400 text-[13px] font-bold text-amber-900 shadow"
                style={{ left: `${38 + ((i * 37) % 54)}%` }}
                initial={{ y: -150, opacity: 0, rotate: -20 }}
                animate={{ y: [-150, 96, 84], opacity: [0, 1, 0], rotate: [-20, 14, 0] }}
                transition={{ duration: 0.62, delay: 0.08 + i * 0.1, times: [0, 0.8, 1], ease: "easeIn" }}>₹</motion.span>
            ))}
            <motion.div className="absolute inset-x-0 bottom-0 text-center text-[88px] leading-none drop-shadow-lg"
              animate={{ scale: [1, 1.1, 0.96, 1.07, 1], rotate: [0, -5, 4, -3, 0] }}
              transition={{ duration: 0.5 + run.n * 0.1, delay: 0.4, ease: "easeInOut" }}>🐷</motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
