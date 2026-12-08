"use client";
/** PWA install helpers: captures the browser's install prompt and detects iOS / already-installed. */
interface BIPEvent extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> }
let deferred: BIPEvent | null = null;
const listeners = new Set<() => void>();
const KEY = "servare:install:dismissed";
let started = false;

export function initInstall() {
  if (started || typeof window === "undefined") return;
  started = true;
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e as BIPEvent; listeners.forEach((l) => l()); });
  window.addEventListener("appinstalled", () => { deferred = null; listeners.forEach((l) => l()); });
}
export const subscribeInstall = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb); }; };
export const canPrompt = () => !!deferred;
export const isStandalone = () => typeof window !== "undefined" && (window.matchMedia?.("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true);
export const isIOS = () => typeof navigator !== "undefined" && /iphone|ipad|ipod/i.test(navigator.userAgent);
export async function promptInstall(): Promise<boolean> {
  if (!deferred) return false;
  await deferred.prompt();
  const { outcome } = await deferred.userChoice;
  deferred = null; listeners.forEach((l) => l());
  return outcome === "accepted";
}
export const installDismissed = () => { try { return localStorage.getItem(KEY) === "1"; } catch { return false; } };
export const dismissInstall = () => { try { localStorage.setItem(KEY, "1"); } catch { /* ignore */ } listeners.forEach((l) => l()); };
