"use client";
import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, CircleAlert, WifiOff } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useOnline } from "@/hooks/use-online";
import { IS_DEMO } from "@/lib/demo-mode";
import { isIOS, isStandalone } from "@/lib/install";

interface Info { worker: boolean; files: number; persisted: boolean | null; usage?: number; quota?: number }
const mb = (n?: number) => (n === undefined ? "–" : n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);

/** Lets you verify, on your own device, that Stashh will open with no internet at all. */
export function OfflineCard() {
  const online = useOnline();
  const [info, setInfo] = useState<Info | null>(null);

  const check = useCallback(async () => {
    const worker = "serviceWorker" in navigator && !!navigator.serviceWorker.controller;
    let files = 0;
    try { for (const k of await caches.keys()) if (k.startsWith("stashh-")) files += (await (await caches.open(k)).keys()).length; } catch { /* no Cache API */ }
    const persisted = (await navigator.storage?.persisted?.().catch(() => null)) ?? null;
    const est = await navigator.storage?.estimate?.().catch(() => undefined);
    setInfo({ worker, files, persisted, usage: est?.usage, quota: est?.quota });
  }, []);
  useEffect(() => { const id = setTimeout(() => void check(), 0); return () => clearTimeout(id); }, [check]);

  if (IS_DEMO) return null;
  const ready = !!info && info.worker && info.files >= 20;
  const ios = typeof navigator !== "undefined" && isIOS();
  const standalone = typeof window !== "undefined" && isStandalone();

  return (
    <Card id="offline" className="scroll-mt-6">
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><WifiOff className="size-4" />Works without internet</CardTitle>
        <CardDescription>Stashh keeps itself and your data on this device. Try it: switch on airplane mode and open Stashh.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3 text-sm">
        <Row label="Offline-ready" ok={ready} okText="Yes, the app is stored on this device" badText={info ? (info.worker ? "Still downloading, give it a moment" : "Not yet. Open Stashh once online, then reload") : "Checking…"} />
        <Row label="Cached files" plain={info ? String(info.files) : "…"} />
        <Row label="Data protection" ok={info?.persisted === true} okText="Protected from automatic clearing" badText={info?.persisted === false ? "Not guaranteed by this browser" : "Not available here"} />
        <Row label="Storage used" plain={info ? `${mb(info.usage)} of ${mb(info.quota)}` : "…"} />
        <Row label="Connection now" plain={online ? "Online" : "Offline"} />
        {info?.persisted === false && (
          <Button variant="outline" size="sm" onClick={async () => { const ok = await navigator.storage?.persist?.(); toast[ok ? "success" : "message"](ok ? "Your data is now protected" : "This browser didn’t grant protection. Install the app and keep backups."); void check(); }}>Ask the browser to protect my data</Button>
        )}
        {ios && !standalone && <p className="rounded-xl bg-warn-soft p-3 text-xs text-warn">On iPhone, Safari can clear a website’s data if you don’t open it for about a week. Add Stashh to your Home Screen (Share → Add to Home Screen) to avoid that, and keep a backup.</p>}
        <p className="text-xs text-muted-foreground">Only two things need internet: opening WhatsApp from a reminder, and installing a new version of the app.</p>
      </CardContent>
    </Card>
  );
}

function Row({ label, ok, okText, badText, plain }: { label: string; ok?: boolean; okText?: string; badText?: string; plain?: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-muted-foreground">{label}</span>
      {plain !== undefined ? <span className="tabular font-medium">{plain}</span> : ok ? <Badge variant="owed" className="gap-1 text-xs"><CheckCircle2 />{okText}</Badge> : <Badge variant="warn" className="gap-1 text-xs"><CircleAlert />{badText}</Badge>}
    </div>
  );
}
