"use client";
import { useState } from "react";
import { toast } from "sonner";
import { format, differenceInCalendarDays, parseISO } from "date-fns";
import { ArrowDownToLine, CalendarClock, Pencil, PiggyBank, Trash2, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { EvilButton } from "@/components/ui/evil-button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Amount } from "@/components/common/amount";
import { CountUp } from "@/components/common/count-up";
import { DetailSheet } from "@/components/common/detail-sheet";
import { ProgressRing } from "@/components/common/progress-ring";
import { useLedger } from "@/hooks/use-ledger";
import { useUI } from "@/hooks/use-ui";
import { ops, LedgerError } from "@/lib/db/ops";
import { GULLAK_HUES, soft } from "@/lib/gullak-style";
import { MILESTONES, milestoneOf } from "@/lib/savings";
import { formatDate, formatTimestamp } from "@/lib/dates";
import { formatINR } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { GullakView } from "@/lib/types";

export function GullakDetail() {
  const { gullakId, closeGullak, openStash, openGullakForm } = useUI();
  const { gullaks, today } = useLedger();
  const v = gullakId ? gullaks.find((g) => g.id === gullakId) : undefined;
  const [last, setLast] = useState<GullakView | undefined>(v);
  if (v && v !== last) setLast(v);
  const g = v ?? last;
  const [del, setDel] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!g) return null;

  const hue = GULLAK_HUES[g.color];
  const reached = milestoneOf(g.progress);
  const remaining = g.target ? Math.max(0, g.target - g.balance) : 0;
  const daysLeft = g.targetDate ? differenceInCalendarDays(parseISO(g.targetDate), parseISO(today)) : null;
  const perDay = g.target && !g.reached && daysLeft && daysLeft > 0 ? Math.ceil(remaining / daysLeft) : null;
  const history = [...g.txns].reverse();

  async function doDelete() {
    setBusy(true);
    try { await ops.deleteGullak(g!.id); toast.success(`${g!.name} deleted`); setDel(false); closeGullak(); }
    catch (e) { toast.error(e instanceof LedgerError ? e.message : "Could not delete."); } finally { setBusy(false); }
  }

  return (
    <>
      <DetailSheet open={!!v} onOpenChange={(o) => !o && closeGullak()} title={g.name} description="Gullak balance, goal and history"
        header={<div className="flex items-center gap-2 pt-1"><span className="grid size-9 place-items-center rounded-xl text-xl" style={{ background: soft(g.color) }}>{g.emoji}</span><h2 className="truncate text-lg font-semibold">{g.name}</h2></div>}>
        <div className="grid grid-cols-1 gap-5">
          <div className="grid justify-items-center gap-3 pt-2 text-center">
            {g.target ? (
              <ProgressRing value={g.progress} size={170} stroke={14} color={hue}>
                <div>
                  <p className="tabular text-3xl font-semibold" data-testid="gullak-pct">{Math.round(g.progress * 100)}%</p>
                  <p className="text-xs text-muted-foreground">of <Amount paise={g.target} /></p>
                </div>
              </ProgressRing>
            ) : <span className="grid size-24 place-items-center rounded-3xl text-5xl" style={{ background: soft(g.color) }}>{g.emoji}</span>}
            <div>
              <p className="text-sm text-muted-foreground">Saved</p>
              <CountUp paise={g.balance} className="text-4xl font-semibold tracking-tight" />
            </div>
            {g.target ? (
              <p className="text-sm text-muted-foreground">
                {g.reached ? <span className="inline-flex items-center gap-1 font-medium text-foreground"><Trophy className="size-4" />Goal reached!</span> : <><Amount paise={remaining} className="font-medium text-foreground" /> to go</>}
                {perDay ? <> · about <Amount paise={perDay} className="font-medium text-foreground" />/day to hit it by {formatDate(g.targetDate)}</> : null}
                {daysLeft !== null && daysLeft <= 0 && !g.reached ? <> · target date passed</> : null}
              </p>
            ) : null}
          </div>

          {g.target ? (
            <div className="flex justify-center gap-2" aria-label="Milestones">
              {MILESTONES.map((m) => (
                <span key={m} className={cn("rounded-full border px-3 py-1 text-xs font-medium transition", reached >= m ? "animate-pop border-transparent bg-brand text-brand-ink" : "text-muted-foreground")}>{m === 100 ? "🏆 " : ""}{m}%</span>
              ))}
            </div>
          ) : null}

          <div className="grid gap-2">
            <EvilButton block size="lg" onClick={() => openStash({ gullakId: g.id })}><PiggyBank />Add money</EvilButton>
            <div className="grid grid-cols-3 gap-2">
              <Button variant="outline" size="sm" disabled={g.balance <= 0} onClick={() => openStash({ gullakId: g.id, type: "withdrawal" })}><ArrowDownToLine />Withdraw</Button>
              <Button variant="outline" size="sm" onClick={() => openGullakForm(g.id)}><Pencil />Edit</Button>
              <Button variant="outline" size="sm" className="text-destructive hover:text-destructive" onClick={() => setDel(true)}><Trash2 />Delete</Button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Stat label="Total deposited" paise={g.deposited} />
            <Stat label="Total withdrawn" paise={g.withdrawn} />
          </div>
          {g.targetDate && <p className="flex items-center gap-1.5 text-sm text-muted-foreground"><CalendarClock className="size-4" />Target date {formatDate(g.targetDate)}{daysLeft !== null && daysLeft > 0 ? ` · ${daysLeft} days left` : ""}</p>}
          {g.notes && <p className="rounded-xl bg-muted/60 p-3 text-sm whitespace-pre-wrap">{g.notes}</p>}

          <Separator />
          <div>
            <h3 className="mb-4 text-sm font-semibold">History</h3>
            {history.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">Nothing here yet. Add your first deposit!</p> : (
              <ul className="divide-y">
                {history.map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{t.type === "deposit" ? "Deposit" : "Withdrawal"}</p>
                      <p className="text-xs text-muted-foreground">{format(parseISO(t.date), "d MMM yyyy")} · logged {formatTimestamp(t.createdAt)}</p>
                      {t.notes && <p className="mt-0.5 text-sm break-words text-foreground/80">{t.notes}</p>}
                    </div>
                    <Amount paise={t.amount} sign={t.type === "deposit" ? "+" : "−"} className={cn("font-semibold", t.type === "deposit" && "text-owed")} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </DetailSheet>

      <AlertDialog open={del} onOpenChange={setDel}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {g.name}?</AlertDialogTitle>
            <AlertDialogDescription>This permanently deletes the gullak and its {g.txns.length} savings {g.txns.length === 1 ? "entry" : "entries"} ({formatINR(g.balance)} balance). If you spent the money, withdraw it instead so your history stays.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={busy} className="bg-destructive-solid text-white hover:bg-destructive-solid/90" onClick={(e) => { e.preventDefault(); void doDelete(); }}>Delete gullak</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function Stat({ label, paise }: { label: string; paise: number }) {
  return <div className="rounded-xl border bg-card px-3.5 py-3"><p className="text-xs text-muted-foreground">{label}</p><Amount paise={paise} className="text-base font-semibold" /></div>;
}
