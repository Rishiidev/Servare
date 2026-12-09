"use client";
import { useRef, useState } from "react";
import { useTheme } from "next-themes";
import { formatDistanceToNowStrict, format } from "date-fns";
import { toast } from "sonner";
import { AlertTriangle, DatabaseBackup, FileSpreadsheet, FileUp, Monitor, Moon, ShieldCheck, Sparkles, Sun, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { PageHeader } from "@/components/layout/page-header";
import { useLedger } from "@/hooks/use-ledger";
import { useLiveQuery } from "dexie-react-hooks";
import { exportBackup, parseBackup, restoreBackup, clearAllData, type ParseResult } from "@/lib/db/backup";
import { buildSavingsCsv, buildTransactionsCsv } from "@/lib/csv";
import { OfflineCard } from "@/components/settings/offline-card";
import { SecurityCard } from "@/components/settings/security-card";
import { InstallCard } from "@/components/home/install-card";
import { ModeCards } from "@/components/layout/mode-picker";
import { MODE_INFO, setAppMode, showsSavings, useAppMode } from "@/lib/mode";
import { downloadText } from "@/lib/download";
import { hasDemoData, loadDemoData, removeDemoData } from "@/lib/db/demo";
import { ops } from "@/lib/db/ops";
import { SETTING_KEYS } from "@/lib/constants";
import { db } from "@/lib/db";
import { cn } from "@/lib/utils";

const stamp = () => format(new Date(), "yyyy-MM-dd-HHmm");

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { views, people, txns, gullaks, savingsTxns, lastBackupAt, backupReminderDays } = useLedger();
  const mode = useAppMode();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Extract<ParseResult, { ok: true }> | null>(null);
  const [restoreErrors, setRestoreErrors] = useState<string[]>([]);
  const [confirmErase, setConfirmErase] = useState(false);
  const [eraseText, setEraseText] = useState("");
  const [busy, setBusy] = useState(false);
  const demo = useLiveQuery(() => hasDemoData(), []);
  const hasData = people.length + views.length + gullaks.length > 0;

  async function backupJson() {
    const file = await exportBackup();
    downloadText(`stashh-backup-${stamp()}.json`, JSON.stringify(file, null, 2), "application/json");
    await ops.setSetting(SETTING_KEYS.lastBackupAt, Date.now());
    toast.success(`Backup saved: ${file.counts.debts} records, ${file.counts.gullaks} gullaks, ${file.counts.transactions + file.counts.savingsTransactions} ledger entries`);
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setRestoreErrors([]);
    if (f.size > 50 * 1024 * 1024) return setRestoreErrors(["File is too large to be a ledger backup."]);
    const result = parseBackup(await f.text());
    if (result.ok) setPending(result); else setRestoreErrors(result.errors);
  }

  async function doRestore() {
    if (!pending) return;
    setBusy(true);
    try {
      await restoreBackup(pending.file);
      toast.success(`Restored ${pending.summary.debts} records, ${pending.summary.gullaks} gullaks and ${pending.summary.transactions + pending.summary.savingsTransactions} ledger entries`);
      setPending(null);
    } catch { toast.error("Restore failed. Your existing data was not changed."); } finally { setBusy(false); }
  }

  async function downloadCurrentFirst() {
    const file = await exportBackup();
    downloadText(`stashh-before-restore-${stamp()}.json`, JSON.stringify(file, null, 2), "application/json");
    await ops.setSetting(SETTING_KEYS.lastBackupAt, Date.now());
    toast.success("Current data saved to a file");
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      <PageHeader title="Settings" search={false} />

      <Card>
        <CardHeader><CardTitle>What do you track?</CardTitle><CardDescription>Switching only hides or shows areas. Nothing is deleted, and you can switch back any time.</CardDescription></CardHeader>
        <CardContent>
          <ModeCards value={mode ?? null} onChange={(m) => { setAppMode(m); toast.success(`Now showing: ${MODE_INFO[m].title}`); }} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Appearance</CardTitle></CardHeader>
        <CardContent>
          <div role="radiogroup" aria-label="Theme" className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1">
            {([["light", "Light", Sun], ["dark", "Dark", Moon], ["system", "System", Monitor]] as const).map(([v, label, Icon]) => (
              <button key={v} role="radio" aria-checked={theme === v} onClick={() => setTheme(v)} className={cn("flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-medium transition", theme === v ? "bg-card shadow-sm" : "text-muted-foreground")}><Icon className="size-4" />{label}</button>
            ))}
          </div>
        </CardContent>
      </Card>

      <OfflineCard />

      <InstallCard always />

      <SecurityCard />

      <Card id="backup" className="scroll-mt-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><DatabaseBackup className="size-4" />Backup &amp; restore</CardTitle>
          <CardDescription>There is no cloud copy. Your data lives only in this browser, so back it up regularly.</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4">
          <div className="flex items-center justify-between rounded-xl bg-muted/70 px-4 py-3 text-sm">
            <span className="text-muted-foreground">Last backup</span>
            <span data-testid="last-backup" className="font-medium">{lastBackupAt ? `${format(lastBackupAt, "d MMM yyyy, h:mm a")} (${formatDistanceToNowStrict(lastBackupAt)} ago)` : "Never"}</span>
          </div>
          <div className="grid grid-cols-1 gap-2">
            <Button size="lg" onClick={() => void backupJson()} disabled={!hasData}><DatabaseBackup />Export full backup (JSON)</Button>
            <Button variant="outline" onClick={() => { downloadText(`stashh-transactions-${stamp()}.csv`, "﻿" + buildTransactionsCsv(views), "text/csv;charset=utf-8"); toast.success("Transactions exported as CSV"); }} disabled={!txns.length}><FileSpreadsheet />Export transactions (CSV)</Button>
            {showsSavings(mode) && <Button variant="outline" onClick={() => { downloadText(`stashh-savings-${stamp()}.csv`, "\ufeff" + buildSavingsCsv(gullaks), "text/csv;charset=utf-8"); toast.success("Savings exported as CSV"); }} disabled={!savingsTxns.length}><FileSpreadsheet />Export savings (CSV)</Button>}
            <Button variant="outline" onClick={() => fileRef.current?.click()}><FileUp />Restore from backup file…</Button>
            <input ref={fileRef} data-testid="restore-input" type="file" accept="application/json,.json" className="hidden" onChange={onFile} />
          </div>
          {restoreErrors.length > 0 && (
            <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm">
              <p className="flex items-center gap-1.5 font-medium text-destructive"><AlertTriangle className="size-4" />Backup rejected, nothing was changed</p>
              <ul className="mt-1 list-disc pl-5 text-muted-foreground">{restoreErrors.map((e) => <li key={e}>{e}</li>)}</ul>
            </div>
          )}
          <Separator />
          <div className="grid grid-cols-1 gap-2">
            <p className="text-sm font-medium">Backup reminder</p>
            <Select value={String(backupReminderDays)} onValueChange={(v) => void ops.setSetting(SETTING_KEYS.backupReminderDays, Number(v))}>
              <SelectTrigger aria-label="Backup reminder interval"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="3">Remind me every 3 days</SelectItem><SelectItem value="7">Remind me every week</SelectItem>
                <SelectItem value="14">Remind me every 2 weeks</SelectItem><SelectItem value="30">Remind me every month</SelectItem><SelectItem value="0">Don’t remind me</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">A banner appears on the Overview when your last backup is older than this.</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><ShieldCheck className="size-4" />Privacy</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-1 gap-1 text-sm text-muted-foreground">
          <p>No account, no server, no tracking. Everything is stored in IndexedDB on this device and the app works fully offline once installed.</p>
          <p className="mt-1 flex items-center gap-2"><Badge variant="secondary">{people.length} {people.length === 1 ? "person" : "people"}</Badge><Badge variant="secondary">{views.length} {views.length === 1 ? "record" : "records"}</Badge><Badge variant="secondary">{gullaks.length} {gullaks.length === 1 ? "gullak" : "gullaks"}</Badge><Badge variant="secondary">{txns.length} ledger {txns.length === 1 ? "entry" : "entries"}</Badge></p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Sparkles className="size-4" />Demo data</CardTitle>
          <CardDescription>Optional sample records and gullaks to explore the app. Remove them any time; your own records are never touched.</CardDescription>
        </CardHeader>
        <CardContent className="flex gap-2">
          <Button variant="outline" disabled={!!demo} onClick={async () => { await loadDemoData(); toast.success("Demo data added"); }}>Load demo data</Button>
          <Button variant="outline" disabled={!demo} onClick={async () => { await removeDemoData(); toast.success("Demo data removed"); }}>Remove demo data</Button>
        </CardContent>
      </Card>

      <Card className="border-destructive/30">
        <CardHeader><CardTitle className="text-destructive">Danger zone</CardTitle><CardDescription>Permanently erase every person, record, gullak and ledger entry from this device.</CardDescription></CardHeader>
        <CardContent><Button variant="destructive" disabled={!hasData} onClick={() => { setEraseText(""); setConfirmErase(true); }}><Trash2 />Erase all data…</Button></CardContent>
      </Card>

      <AlertDialog open={!!pending} onOpenChange={(o) => !o && !busy && setPending(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Replace your current data?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="grid grid-cols-1 gap-2 text-sm text-muted-foreground">
                <p>This backup passed all integrity checks and contains <strong className="text-foreground">{pending?.summary.people} people, {pending?.summary.debts} records, {pending?.summary.gullaks} gullaks and {(pending?.summary.transactions ?? 0) + (pending?.summary.savingsTransactions ?? 0)} ledger entries</strong>{pending && <> exported {format(new Date(pending.summary.exportedAt), "d MMM yyyy, h:mm a")}</>}.</p>
                <p>Restoring <strong className="text-foreground">replaces</strong> your current {people.length} people, {views.length} records, {gullaks.length} gullaks and {txns.length + savingsTxns.length} entries. Nothing is merged.</p>
                {hasData && <button type="button" className="w-fit text-left underline underline-offset-4" onClick={() => void downloadCurrentFirst()}>Download my current data first</button>}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={busy} onClick={(e) => { e.preventDefault(); void doRestore(); }}>Replace with backup</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={confirmErase} onOpenChange={setConfirmErase}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Erase all data?</AlertDialogTitle>
            <AlertDialogDescription>This deletes {people.length} people, {views.length} records, {gullaks.length} gullaks and {txns.length + savingsTxns.length} ledger entries from this device. It can’t be undone unless you have a backup. Type <strong>ERASE</strong> to confirm.</AlertDialogDescription>
          </AlertDialogHeader>
          <Input value={eraseText} onChange={(e) => setEraseText(e.target.value)} aria-label="Type ERASE to confirm" placeholder="ERASE" autoComplete="off" />
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={eraseText !== "ERASE"} className="bg-destructive-solid text-white hover:bg-destructive-solid/90" onClick={async () => { await clearAllData(); toast.success("All data erased"); }}>Erase everything</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <p className="pb-2 text-center text-xs text-muted-foreground">Stashh · v1.1 · {db.name}</p>
    </div>
  );
}
