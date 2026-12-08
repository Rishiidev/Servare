"use client";
import { useEffect } from "react";
import { ThemeProvider } from "next-themes";
import { LedgerProvider } from "@/hooks/use-ledger";
import { UIProvider } from "@/hooks/use-ui";
import { Toaster } from "@/components/ui/sonner";
import { AppShell } from "@/components/layout/app-shell";
import { GlobalOverlays } from "@/components/global-overlays";
import { CoinDropHost } from "@/components/fx/coin-drop";
import { DeepLinks } from "@/components/deep-links";
import { LockGate } from "@/components/layout/lock-gate";
import { initInstall } from "@/lib/install";
import { IS_DEMO } from "@/lib/demo-mode";
import { clearAllData } from "@/lib/db/backup";
import { loadDemoData } from "@/lib/db/demo";

export function Providers({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if (IS_DEMO) {
      // The embedded website demo: fresh sample data on every load, never touches real user data.
      void clearAllData().then(() => loadDemoData());
      return;
    }
    initInstall();
    // Ask the browser not to evict our IndexedDB data under storage pressure.
    void navigator.storage?.persist?.();
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => undefined);
    }
  }, []);
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
      <LedgerProvider>
        <UIProvider>
          <AppShell>{children}</AppShell>
          <GlobalOverlays />
          <CoinDropHost />
          <DeepLinks />
          <LockGate />
          {IS_DEMO && <p className="pointer-events-none fixed bottom-[5.3rem] left-1/2 z-[60] -translate-x-1/2 rounded-full bg-brand-ink px-3 py-1 text-[11px] font-semibold text-brand shadow">Live demo · resets on reload</p>}
          <Toaster />
        </UIProvider>
      </LedgerProvider>
    </ThemeProvider>
  );
}
