"use client";
import { useSyncExternalStore } from "react";
import { IS_DEMO } from "./demo-mode";
import type { AppMode } from "./types";

const KEY = "servare:mode";
const listeners = new Set<() => void>();

export const MODE_INFO: Record<AppMode, { title: string; blurb: string; emoji: string }> = {
  both: { title: "Both", emoji: "✨", blurb: "Track savings and who owes whom, all in one place." },
  savings: { title: "Savings only", emoji: "🐷", blurb: "Gullaks, goals and a daily saving streak." },
  debt: { title: "Debt tracker only", emoji: "🤝", blurb: "Money you owe, money owed to you, and gratitude." },
};

function read(): AppMode | null {
  if (IS_DEMO) return "both";
  try {
    const v = localStorage.getItem(KEY);
    return v === "both" || v === "debt" || v === "savings" ? v : null;
  } catch { return null; }
}

export function setAppMode(mode: AppMode) {
  try { localStorage.setItem(KEY, mode); } catch { /* private mode: keep in memory only */ }
  listeners.forEach((l) => l());
}

/** `undefined` until hydrated, `null` when the user has not chosen yet. Stored in localStorage (lightweight preference). */
export function useAppMode(): AppMode | null | undefined {
  return useSyncExternalStore(
    (cb) => { listeners.add(cb); window.addEventListener("storage", cb); return () => { listeners.delete(cb); window.removeEventListener("storage", cb); }; },
    read,
    () => undefined,
  );
}

export const showsDebt = (m: AppMode | null | undefined) => m !== "savings";
export const showsSavings = (m: AppMode | null | undefined) => m !== "debt";
