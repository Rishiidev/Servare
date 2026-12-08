"use client";
import confetti from "canvas-confetti";

const KEY = "servare:fx";
/** Celebrations, coin-drops and haptics can be switched off in Settings. */
export function fxEnabled(): boolean {
  try { return localStorage.getItem(KEY) !== "off"; } catch { return true; }
}
export function setFx(on: boolean) {
  try { localStorage.setItem(KEY, on ? "on" : "off"); } catch { /* ignore */ }
}

/** Light haptic tick (Android/Chrome; silently ignored where unsupported, e.g. iOS Safari). */
export function haptic(pattern: number | number[] = 12) {
  if (!fxEnabled()) return;
  try { navigator.vibrate?.(pattern); } catch { /* ignore */ }
}

const reduced = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const COLORS = ["#92fe61", "#103c28", "#d6ff9e", "#ffffff"];

/** Small celebratory burst. Honors reduced-motion and the Settings toggle. */
export function celebrate(size: "small" | "big" = "small") {
  if (!fxEnabled()) return;
  haptic(size === "big" ? [20, 40, 30] : 15);
  if (reduced()) return;
  const base = { colors: COLORS, disableForReducedMotion: true, zIndex: 200, ticks: 160 };
  if (size === "small") confetti({ ...base, particleCount: 36, spread: 60, startVelocity: 32, origin: { y: 0.75 } });
  else {
    confetti({ ...base, particleCount: 90, spread: 80, startVelocity: 45, origin: { x: 0.2, y: 0.7 } });
    confetti({ ...base, particleCount: 90, spread: 80, startVelocity: 45, origin: { x: 0.8, y: 0.7 } });
  }
}

/** Coins drop into a piggy bank (rendered by <CoinDropHost/>). More money = more coins. */
export function playCoins(amountPaise: number) {
  if (!fxEnabled() || reduced()) return;
  window.dispatchEvent(new CustomEvent("servare:coins", { detail: { amount: amountPaise } }));
}
