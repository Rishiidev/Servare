"use client";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Delete, Lock } from "lucide-react";
import { motion, useAnimation } from "motion/react";
import { LogoMark } from "@/components/common/logo";
import { hasPin, lockoutRemaining, pinLength, verifyPin } from "@/lib/lock";
import { IS_DEMO } from "@/lib/demo-mode";
import { haptic } from "@/lib/feedback";
import { cn } from "@/lib/utils";

let locked: boolean | null = null;
const subs = new Set<() => void>();
const getLocked = () => { if (locked === null) locked = hasPin(); return locked; };
const setLocked = (v: boolean) => { locked = v; subs.forEach((s) => s()); };
export const lockNow = () => { if (hasPin()) setLocked(true); };
const AUTO_LOCK_MS = 60_000;

/** Optional PIN screen lock; re-locks after a minute in the background. It locks the UI; it does not encrypt data. */
export function LockGate() {
  const isLocked = useSyncExternalStore((cb) => { subs.add(cb); return () => { subs.delete(cb); }; }, getLocked, () => false);
  const [pin, setPin] = useState("");
  const [wait, setWait] = useState(0);
  const shake = useAnimation();
  const away = useRef(0);

  useEffect(() => {
    if (IS_DEMO) return;
    const onVis = () => {
      if (document.hidden) away.current = Date.now();
      else if (away.current && Date.now() - away.current > AUTO_LOCK_MS) lockNow();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  useEffect(() => {
    if (!isLocked) return;
    const tick = () => setWait(Math.ceil(lockoutRemaining() / 1000));
    const first = setTimeout(tick, 0);
    const t = setInterval(tick, 500);
    return () => { clearTimeout(first); clearInterval(t); };
  }, [isLocked]);

  const submit = useCallback(async (p: string) => {
    if (await verifyPin(p)) { setPin(""); setLocked(false); haptic(10); return; }
    haptic([30, 40, 30]); setPin(""); setWait(Math.ceil(lockoutRemaining() / 1000));
    await shake.start({ x: [0, -12, 12, -8, 8, 0], transition: { duration: 0.4 } });
  }, [shake]);

  const press = (d: string) => {
    if (wait > 0) return;
    const len = pinLength();
    const next = (pin + d).slice(0, len);
    setPin(next);
    if (next.length === len) void submit(next);
  };

  useEffect(() => {
    if (!isLocked) return;
    const onKey = (e: KeyboardEvent) => { if (/^\d$/.test(e.key)) press(e.key); else if (e.key === "Backspace") setPin((p) => p.slice(0, -1)); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!isLocked) return null;
  const len = pinLength();
  return (
    <div role="dialog" aria-modal="true" aria-label="Servare is locked" className="fixed inset-0 z-[300] grid place-items-center overflow-y-auto bg-background pt-safe pb-safe">
      <div className="w-full max-w-xs px-6 py-10 text-center">
        <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-brand text-brand-ink"><LogoMark className="size-10" /></span>
        <h1 className="mt-5 flex items-center justify-center gap-1.5 text-lg font-semibold"><Lock className="size-4" />Enter your PIN</h1>
        <motion.div animate={shake} className="my-6 flex justify-center gap-3" aria-live="polite" aria-label={`${pin.length} of ${len} digits entered`}>
          {Array.from({ length: len }, (_, i) => <span key={i} className={cn("size-3.5 rounded-full border-2 transition", i < pin.length ? "border-foreground bg-foreground" : "border-muted-foreground/40")} />)}
        </motion.div>
        <p className="mb-3 h-5 text-sm text-destructive">{wait > 0 ? `Too many attempts. Try again in ${wait}s.` : ""}</p>
        <div className="grid grid-cols-3 gap-3">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => <Key key={d} onClick={() => press(d)} disabled={wait > 0}>{d}</Key>)}
          <span />
          <Key onClick={() => press("0")} disabled={wait > 0}>0</Key>
          <Key onClick={() => setPin((p) => p.slice(0, -1))} label="Delete"><Delete className="mx-auto size-5" /></Key>
        </div>
      </div>
    </div>
  );
}

function Key({ children, onClick, disabled, label }: { children: React.ReactNode; onClick: () => void; disabled?: boolean; label?: string }) {
  return <button type="button" aria-label={label} disabled={disabled} onClick={onClick} className="grid h-16 place-items-center rounded-2xl border bg-card text-2xl font-semibold transition active:scale-90 active:bg-brand disabled:opacity-40">{children}</button>;
}
