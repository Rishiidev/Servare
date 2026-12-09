"use client";
import { useEffect } from "react";
import { toast } from "sonner";
import { initInstall } from "@/lib/install";
import { IS_DEMO } from "@/lib/demo-mode";

const READY_KEY = "servare:offline-ready";

/** Registers the service worker, announces "ready for offline", and applies updates only when the user says so. */
export function PwaManager() {
  useEffect(() => {
    if (IS_DEMO) return;
    initInstall();
    // Ask the browser not to evict our IndexedDB data under storage pressure.
    void navigator.storage?.persist?.();
    if (!("serviceWorker" in navigator) || process.env.NODE_ENV !== "production") return;

    let updating = false;
    const askUpdate = (worker: ServiceWorker) =>
      toast("A new version is ready", { id: "sw-update", duration: Infinity, description: "Update to get the latest improvements.", action: { label: "Update", onClick: () => { updating = true; worker.postMessage("SKIP_WAITING"); } } });

    navigator.serviceWorker.addEventListener("controllerchange", () => { if (updating) window.location.reload(); });

    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).then((reg) => {
      if (reg.waiting && navigator.serviceWorker.controller) askUpdate(reg.waiting);
      reg.addEventListener("updatefound", () => {
        const w = reg.installing;
        w?.addEventListener("statechange", () => {
          if (w.state === "installed" && navigator.serviceWorker.controller) askUpdate(w);
          if (w.state === "activated" && !localStorage.getItem(READY_KEY)) { localStorage.setItem(READY_KEY, "1"); toast.success("Ready to use offline", { description: "Stashh now works without internet, even in airplane mode." }); }
        });
      });
      // check for a new version when the app is brought back to the foreground (at most hourly)
      let last = Date.now();
      document.addEventListener("visibilitychange", () => { if (!document.hidden && Date.now() - last > 3_600_000) { last = Date.now(); void reg.update(); } });
    }).catch(() => undefined);
  }, []);
  return null;
}
