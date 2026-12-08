"use client";
import { useSyncExternalStore } from "react";

/** SSR-safe media query hook (returns `fallback` on the server / first paint). */
export function useMediaQuery(query: string, fallback = false): boolean {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(query);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(query).matches,
    () => fallback,
  );
}
export const useIsDesktop = () => useMediaQuery("(min-width: 768px)");
