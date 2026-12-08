"use client";
import { useState } from "react";
import { toast } from "sonner";
import { BadgeCheck, CalendarClock, HeartHandshake, Pencil, Phone, SlidersHorizontal, Trash2, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Heart, MessageCircle } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Amount } from "@/components/common/amount";
import { DirectionBadge, StatusBadge } from "@/components/common/badges";
import { DetailSheet } from "@/components/common/detail-sheet";
import { TxnTimeline } from "@/components/txn-timeline";
import { AdjustDialog } from "@/components/adjust-dialog";
import { useLedger } from "@/hooks/use-ledger";
import { useUI } from "@/hooks/use-ui";
import { ops, LedgerError } from "@/lib/db/ops";
import { formatDate, todayISO } from "@/lib/dates";
import { isActive, compareTxnDesc } from "@/lib/ledger";
import { formatINR } from "@/lib/money";
import { celebrate } from "@/lib/feedback";
import { cn } from "@/lib/utils";

type Confirm = "settle" | "writeoff" | "delete" | null;

export function RecordDetail() {
  const { recordId, closeRecord, openRepay, openEdit, openPerson, openNudge, openThanks } = useUI();
  const { views } = useLedger();
  const v = recordId ? views.find((x) => x.id === recordId) : undefined;
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  // keep the last view while the sheet animates closed
  const [last, setLast] = useState(v);
  if (v && v !== last) setLast(v);
  const view = v ?? last;

  async function run(fn: () => Promise<void>, ok: string, closeAfter = false) {
    setBusy(true);
    try { await fn(); toast.success(ok); setConfirm(null); setNote(""); if (closeAfter) closeRecord(); }
    catch (e) { toast.error(e instanceof LedgerError ? e.message : "Something went wrong. Nothing was changed."); }
    finally { setBusy(false); }
  }

  if (!view) return null;
  const active = isActive(view.status);
  const iPay = view.direction === "owe";
  const gross = view.opening + view.increases;
  const pct = gross ? Math.min(100, Math.round(((view.repaid + view.writtenOff) / gross) * 100)) : 0;
  const name = view.person?.name ?? "Unknown";
  const history = [...view.txns].sort(compareTxnDesc);

  return (
    <>
      <DetailSheet
        open={!!v} onOpenChange={(o) => !o && closeRecord()} title={`Record with ${name}`} description="Record details, actions and ledger history"
        header={
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <DirectionBadge direction={view.direction} /><StatusBadge view={view} />
          </div>
        }
      >
        <div className="grid grid-cols-1 gap-5">
          <div>
            <button type="button" onClick={() => view.person && openPerson(view.person.id)} className="text-left text-sm text-muted-foreground underline-offset-4 hover:underline">{name}</button>
            <p className="mt-0.5 text-sm text-muted-foreground">{iPay ? "You owe" : "Owes you"}</p>
            <p className={cn("tabular text-4xl font-semibold tracking-tight", active ? (iPay ? "text-owe" : "text-owed") : "text-muted-foreground")}>
              {formatINR(view.outstanding)}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {active ? <>outstanding of <Amount paise={gross} /></> : view.status === "written_off" ? "Written off, kept in history" : "Fully settled, kept in history"}
            </p>
            {gross > 0 && <Progress value={pct} className="mt-3" indicatorClassName={iPay ? "bg-owe" : "bg-owed"} />}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Stat label="Original" paise={view.opening} />
            <Stat label={iPay ? "Repaid" : "Received"} paise={view.repaid} />
            {view.writtenOff > 0 && <Stat label="Written off" paise={view.writtenOff} />}
            {(view.increases > 0 || view.decreases > 0) && <Stat label="Adjustments" paise={view.increases - view.decreases} signed />}
          </div>

          <div className="grid grid-cols-1 gap-2">
            {active ? (
              <>
                <Button size="lg" onClick={() => openRepay({ debtId: view.id })}><Wallet />{iPay ? "Record repayment" : "Record money received"}</Button>
                <div className="grid grid-cols-3 gap-2">
                  <Button variant="outline" size="sm" onClick={() => setConfirm("settle")}><BadgeCheck />Settle</Button>
                  <Button variant="outline" size="sm" onClick={() => setAdjustOpen(true)}><SlidersHorizontal />Adjust</Button>
                  <Button variant="outline" size="sm" onClick={() => setConfirm("writeoff")}><HeartHandshake />Write off</Button>
                </div>
              </>
            ) : (
              <Button variant="outline" onClick={() => setAdjustOpen(true)}><SlidersHorizontal />Adjust balance (re-open)</Button>
            )}
            {view.direction === "owed" && active && (
              <Button variant="outline" onClick={() => openNudge(view.id)}><MessageCircle />Send a gentle reminder</Button>
            )}
            {view.direction === "owe" && (
              <Button variant="outline" onClick={() => openThanks(view.id)}><Heart />{active ? "Send a thank-you card" : "Say thank you with a card"}</Button>
            )}
            <div className="grid grid-cols-2 gap-2">
              <Button variant="ghost" size="sm" onClick={() => openEdit(view.id)}><Pencil />Edit details</Button>
              <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={() => setConfirm("delete")}><Trash2 />Delete</Button>
            </div>
          </div>

          <Separator />
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2.5 text-sm">
            <dt className="text-muted-foreground">Category</dt><dd className="text-right font-medium">{view.category}</dd>
            {view.description && (<><dt className="text-muted-foreground">Reason</dt><dd className="text-right break-words">{view.description}</dd></>)}
            <dt className="text-muted-foreground">Date</dt><dd className="text-right">{formatDate(view.dateCreated)}</dd>
            {view.dueDate && (<><dt className="text-muted-foreground">Due</dt><dd className={cn("flex items-center justify-end gap-1 text-right", view.overdue && "font-medium text-destructive")}><CalendarClock className="size-3.5" />{formatDate(view.dueDate)}{view.overdue && " · overdue"}</dd></>)}
            {view.person?.mobile && (<><dt className="text-muted-foreground">Mobile</dt><dd className="text-right"><a className="inline-flex items-center gap-1 underline-offset-4 hover:underline" href={`tel:${view.person.mobile}`}><Phone className="size-3.5" />{view.person.mobile}</a></dd></>)}
            {view.notes && (<><dt className="text-muted-foreground">Notes</dt><dd className="text-right break-words whitespace-pre-wrap">{view.notes}</dd></>)}
          </dl>

          <Separator />
          <div>
            <h3 className="mb-4 text-sm font-semibold">Ledger history</h3>
            <TxnTimeline txns={history} direction={view.direction} />
          </div>
        </div>
      </DetailSheet>

      <AdjustDialog key={view.id} view={view} open={adjustOpen} onOpenChange={setAdjustOpen} />

      <AlertDialog open={confirm === "settle"} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Settle in full?</AlertDialogTitle>
            <AlertDialogDescription>
              This records a {iPay ? "repayment" : "receipt"} of {formatINR(view.outstanding)} for {name} and closes the record. It stays in your history.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={busy} onClick={(e) => { e.preventDefault(); void run(async () => { await ops.settleInFull(view.id, todayISO()); celebrate("big"); }, "Settled in full 🎉"); }}>Settle {formatINR(view.outstanding)}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={confirm === "writeoff"} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Forgive / write off {formatINR(view.outstanding)}?</AlertDialogTitle>
            <AlertDialogDescription>
              This closes the record <strong>without any payment</strong>. It is not counted as {iPay ? "repaid" : "received"}, and is kept in history as a “Write Off”. You can re-open it later with an adjustment.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Reason (optional)" aria-label="Write-off reason" />
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Keep open</AlertDialogCancel>
            <AlertDialogAction disabled={busy} onClick={(e) => { e.preventDefault(); void run(() => ops.writeOff(view.id, todayISO(), note), "Written off"); }}>Write off</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={confirm === "delete"} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this record?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the {formatINR(gross)} record and its {view.txns.length} ledger {view.txns.length === 1 ? "entry" : "entries"}. Use this only for mistakes. To close a record, settle or write it off instead.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={busy} className="bg-destructive-solid text-white hover:bg-destructive-solid/90" onClick={(e) => { e.preventDefault(); void run(() => ops.deleteRecord(view.id), "Record deleted", true); }}>Delete permanently</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function Stat({ label, paise, signed }: { label: string; paise: number; signed?: boolean }) {
  return (
    <div className="rounded-xl border bg-card px-3.5 py-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <Amount paise={paise} sign={signed ? (paise >= 0 ? "+" : "−") : undefined} className="text-base font-semibold" />
    </div>
  );
}

