"use client";
import { useEffect, useRef, useState } from "react";
import { animate } from "motion/react";
import { formatINR } from "@/lib/money";

/** Animates an INR amount (paise) from its previous value to the new one. Final value is always exact. */
export function CountUp({ paise, className, duration = 0.8 }: { paise: number; className?: string; duration?: number }) {
  const [shown, setShown] = useState(paise);
  const from = useRef(0);
  const first = useRef(true);
  useEffect(() => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const start = first.current ? 0 : from.current;
    first.current = false;
    if (reduce || start === paise) { from.current = paise; setShown(paise); return; }
    const c = animate(start, paise, { duration, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => { from.current = v; setShown(Math.round(v)); }, onComplete: () => { from.current = paise; setShown(paise); } });
    return () => c.stop();
  }, [paise, duration]);
  return <span className={className} data-value={paise}><span aria-hidden className="tabular whitespace-nowrap">{formatINR(shown)}</span><span className="sr-only">{formatINR(paise)}</span></span>;
}
