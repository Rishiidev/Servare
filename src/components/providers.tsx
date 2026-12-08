"use client";
import { useEffect } from "react";
import { ThemeProvider } from "next-themes";
import { LedgerProvider } from "@/hooks/use-ledger";
import { UIProvider } from "@/hooks/use-ui";
import { Toaster } from "@/components/ui/sonner";
import { AppShell } from "@/components/layout/app-shell";
import { GlobalOverlays } from "@/components/global-overlays";

export function Providers({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // Ask the browser not to evict our IndexedDB data under storage pressure.
    void navigator.storage?.persist?.();
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => undefined);
    }
  }, []);
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <LedgerProvider>
        <UIProvider>
          <AppShell>{children}</AppShell>
          <GlobalOverlays />
          <Toaster />
        </UIProvider>
      </LedgerProvider>
    </ThemeProvider>
  );
}
