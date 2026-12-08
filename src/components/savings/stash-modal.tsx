"use client";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { EvilButton } from "@/components/ui/evil-button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ResponsiveModal } from "@/components/common/responsive-modal";
import { Field } from "@/components/common/field";
import { DatePicker } from "@/components/common/date-picker";
import { Amount } from "@/components/common/amount";
import { stashDeposit } from "@/components/savings/actions";
import { useLedger } from "@/hooks/use-ledger";
import { useUI } from "@/hooks/use-ui";
import { ops, LedgerError } from "@/lib/db/ops";
import { formatINR, paiseToInput, toPaise } from "@/lib/money";
import { todayISO } from "@/lib/dates";
import { haptic } from "@/lib/feedback";
import { cn } from "@/lib/utils";

const CHIPS = [50, 100, 500, 1000];

export function StashModal() {
  const { stash, closeStash } = useUI();
  return stash ? <StashForm key={`${stash.gullakId}-${stash.type}`} onClose={closeStash} /> : null;
}

function StashForm({ onClose }: { onClose: () => void }) {
  const { stash, openGullakForm } = useUI();
  const { gullaks, streak } = useLedger();
  const deposit = stash?.type !== "withdrawal";
  const [open, setOpen] = useState(true);
  const [gid, setGid] = useState(stash?.gullakId ?? gullaks[0]?.id ?? "");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayISO());
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (!open) { const t = setTimeout(onClose, 250); return () => clearTimeout(t); } }, [open, onClose]);

  const g = useMemo(() => gullaks.find((x) => x.id === gid), [gullaks, gid]);
  const paise = toPaise(amount);

  async function submit(e?: React.FormEvent) {
    e?.preventDefault();
    if (!g) return setError("Choose a gullak.");
    if (paise === null) return setError("Enter an amount greater than ₹0 (max 2 decimals).");
    if (!deposit && paise > g.balance) return setError(`You only have ${formatINR(g.balance)} in this gullak.`);
    setBusy(true);
    try {
      if (deposit) await stashDeposit(g, paise, date, streak, notes);
      else { await ops.withdraw(g.id, paise, date, notes); haptic(10); toast.success(`Took ${formatINR(paise)} out of ${g.emoji} ${g.name}`); }
      setOpen(false);
    } catch (err) { setError(err instanceof LedgerError ? err.message : "Could not save. Please try again."); } finally { setBusy(false); }
  }

  return (
    <ResponsiveModal
      open={open} onOpenChange={setOpen} title={deposit ? "Add to gullak" : "Withdraw from gullak"}
      description={deposit ? "Every deposit is kept in your savings ledger." : "Withdrawals are recorded and can’t exceed your balance."}
      footer={<>
        <EvilButton type="submit" form="stash-form" block size="lg" disabled={busy || !g} tone={deposit ? "brand" : "ink"}>{busy && <Loader2 className="animate-spin" />}{deposit ? "Stash it" : "Withdraw"}</EvilButton>
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
      </>}
    >
      <form id="stash-form" onSubmit={submit} className="grid grid-cols-1 gap-4" noValidate>
        {gullaks.length === 0 ? (
          <div className="rounded-xl border border-dashed p-4 text-center text-sm text-muted-foreground">
            <p>You don’t have a gullak yet.</p>
            <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => { setOpen(false); setTimeout(() => openGullakForm(), 280); }}>Create a gullak</Button>
          </div>
        ) : (
          <Field label="Gullak" htmlFor="st-gullak">
            <Select value={gid || undefined} onValueChange={(v) => { setGid(v); setError(""); }} disabled={!!stash?.gullakId}>
              <SelectTrigger id="st-gullak"><SelectValue placeholder="Choose a gullak" /></SelectTrigger>
              <SelectContent>{gullaks.map((x) => <SelectItem key={x.id} value={x.id}>{x.emoji} {x.name} · {formatINR(x.balance)}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
        )}
        <Field label="Amount (₹)" htmlFor="st-amount" error={error}>
          <div className="relative">
            <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground">₹</span>
            <Input id="st-amount" inputMode="decimal" autoComplete="off" placeholder="0" value={amount} aria-invalid={!!error} className="tabular pl-7 text-xl font-semibold" onChange={(e) => { setAmount(e.target.value); setError(""); }} />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {deposit ? CHIPS.map((c) => (
              <button key={c} type="button" className={cn("rounded-full border bg-card px-3 py-1.5 text-xs font-medium transition active:scale-95 hover:bg-accent")} onClick={() => { setAmount(String((toPaise(amount) ?? 0) / 100 + c)); setError(""); haptic(6); }}>+₹{c}</button>
            )) : g && g.balance > 0 && (
              <button type="button" className="rounded-full border bg-card px-3 py-1.5 text-xs font-medium hover:bg-accent" onClick={() => setAmount(paiseToInput(g.balance))}>All · <Amount paise={g.balance} /></button>
            )}
          </div>
        </Field>
        <Field label="Date"><DatePicker value={date} onChange={setDate} /></Field>
        <Field label="Note" htmlFor="st-notes" optional><Textarea id="st-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={deposit ? "e.g. Skipped the coffee" : "Why are you withdrawing?"} /></Field>
      </form>
    </ResponsiveModal>
  );
}
