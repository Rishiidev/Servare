"use client";
import { useState } from "react";
import Link from "next/link";
import { ShieldAlert, X } from "lucide-react";
import { formatDistanceToNowStrict } from "date-fns";
import { Button } from "@/components/ui/button";
import { useLedger } from "@/hooks/use-ledger";
import { ops } from "@/lib/db/ops";
import { SETTING_KEYS } from "@/lib/constants";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";

/** Manual backup reminder: shown when there is data and the last backup is older than the chosen interval (or never made). */
export function BackupReminder() {
  const { txns, lastBackupAt, backupReminderDays, loading } = useLedger();
  const [now] = useState(() => Date.now());
  const dismissed = useLiveQuery(async () => (await db.settings.get(SETTING_KEYS.reminderDismissedAt))?.value as number | undefined, []);
  if (loading || !txns.length || backupReminderDays === 0) return null;
  const dueMs = backupReminderDays * 86_400_000;
  // never backed up: start counting from the oldest entry, so a brand-new ledger isn't nagged immediately
  const reference = lastBackupAt ?? Math.min(...txns.map((t) => t.createdAt));
  const stale = now - reference > dueMs;
  const snoozed = dismissed !== undefined && now - dismissed < 86_400_000; // hide for a day after dismissing
  if (!stale || snoozed) return null;
  return (
    <div role="status" className="flex items-start gap-3 rounded-xl border border-warn/30 bg-warn-soft p-3.5">
      <ShieldAlert className="mt-0.5 size-5 shrink-0 text-warn" />
      <div className="min-w-0 flex-1 text-sm">
        <p className="font-medium">Back up your data</p>
        <p className="text-muted-foreground">
          Everything lives only on this device. {lastBackupAt ? `Last backup was ${formatDistanceToNowStrict(lastBackupAt)} ago.` : "You haven’t made a backup yet."}
        </p>
        <Button asChild size="sm" className="mt-2.5"><Link prefetch={false} href="/settings#backup">Back up now</Link></Button>
      </div>
      <button aria-label="Remind me tomorrow" className="rounded-full p-1 text-muted-foreground hover:bg-accent" onClick={() => void ops.setSetting(SETTING_KEYS.reminderDismissedAt, Date.now())}><X className="size-4" /></button>
    </div>
  );
}
