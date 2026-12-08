"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EvilButton } from "@/components/ui/evil-button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ResponsiveModal } from "@/components/common/responsive-modal";
import { Field } from "@/components/common/field";
import { DatePicker } from "@/components/common/date-picker";
import { ops, LedgerError } from "@/lib/db/ops";
import { formatINR, toPaise } from "@/lib/money";
import { todayISO } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { AdjustEffect, DebtView } from "@/lib/types";

/** The explicit workflow for changing a balance outside normal repayments (e.g. interest, correction, extra money lent). */
export function AdjustDialog({ view, open, onOpenChange }: { view: DebtView; open: boolean; onOpenChange: (o: boolean) => void }) {
  const [effect, setEffect] = useState<AdjustEffect>("increase");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayISO());
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const paise = toPaise(amount);
    if (paise === null) return setError("Enter an amount greater than ₹0 (max 2 decimals).");
    if (!notes.trim()) return setError("Add a note explaining why the balance is changing.");
    if (effect === "decrease" && paise > view.outstanding) return setError(`A decrease cannot exceed the ${formatINR(view.outstanding)} outstanding.`);
    setBusy(true);
    try {
      await ops.adjust(view.id, paise, effect, date, notes);
      toast.success(`Balance ${effect === "increase" ? "increased" : "decreased"} by ${formatINR(paise)}`);
      onOpenChange(false); setAmount(""); setNotes(""); setError("");
    } catch (err) {
      setError(err instanceof LedgerError ? err.message : "Could not save. Please try again.");
    } finally { setBusy(false); }
  }

  return (
    <ResponsiveModal
      open={open} onOpenChange={onOpenChange} title="Adjust balance"
      description="Use this when the amount itself changed (interest, extra money, a correction). It is recorded as an Adjustment in the ledger, not as a repayment."
      footer={<>
        <EvilButton type="submit" form="adjust-form" block size="lg" disabled={busy}>{busy && <Loader2 className="animate-spin" />}Save adjustment</EvilButton>
        <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
      </>}
    >
      <form id="adjust-form" onSubmit={submit} className="grid grid-cols-1 gap-4" noValidate>
        <div role="radiogroup" className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
          {(["increase", "decrease"] as const).map((k) => (
            <button key={k} type="button" role="radio" aria-checked={effect === k} onClick={() => { setEffect(k); setError(""); }}
              className={cn("rounded-lg px-3 py-2 text-sm font-medium capitalize transition", effect === k ? "bg-card shadow-sm" : "text-muted-foreground")}>
              {k} balance
            </button>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">Current outstanding: <span className="tabular font-medium text-foreground">{formatINR(view.outstanding)}</span></p>
        <Field label="Amount (₹)" htmlFor="adj-amount" error={error}>
          <div className="relative">
            <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground">₹</span>
            <Input id="adj-amount" inputMode="decimal" autoComplete="off" placeholder="0.00" value={amount} className="tabular pl-7 text-lg font-semibold" aria-invalid={!!error} onChange={(e) => { setAmount(e.target.value); setError(""); }} />
          </div>
        </Field>
        <Field label="Date"><DatePicker value={date} onChange={setDate} /></Field>
        <Field label="Reason" htmlFor="adj-notes"><Textarea id="adj-notes" rows={2} value={notes} onChange={(e) => { setNotes(e.target.value); setError(""); }} placeholder="e.g. Added ₹200 more on 12 Dec" /></Field>
      </form>
    </ResponsiveModal>
  );
}
