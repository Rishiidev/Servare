"use client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EvilButton } from "@/components/ui/evil-button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ResponsiveModal } from "@/components/common/responsive-modal";
import { Field } from "@/components/common/field";
import { DatePicker } from "@/components/common/date-picker";
import { Amount } from "@/components/common/amount";
import { useLedger } from "@/hooks/use-ledger";
import { useUI } from "@/hooks/use-ui";
import { ops, LedgerError } from "@/lib/db/ops";
import { isActive } from "@/lib/ledger";
import { formatINR, paiseToInput, toPaise } from "@/lib/money";
import { todayISO } from "@/lib/dates";
import { celebrate } from "@/lib/feedback";

export function RepayModal() {
  const { repay, closeRepay } = useUI();
  return repay ? <RepayForm key={`${repay.debtId}-${repay.direction}`} onClose={closeRepay} /> : null;
}

function RepayForm({ onClose }: { onClose: () => void }) {
  const { repay, openAdd } = useUI();
  const { views } = useLedger();
  const [open, setOpen] = useState(true);
  const [debtId, setDebtId] = useState(repay?.debtId ?? "");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayISO());
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const fixed = repay?.debtId ? views.find((v) => v.id === repay.debtId) : undefined;
  const direction = fixed?.direction ?? repay?.direction ?? "owe";
  const choices = views.filter((v) => v.direction === direction && isActive(v.status)).toSorted((a, b) => b.lastActivity - a.lastActivity);
  const target = fixed ?? choices.find((v) => v.id === debtId);
  const iPay = direction === "owe";
  const title = iPay ? "Record repayment" : "Record money received";

  useEffect(() => { if (!open) { const t = setTimeout(onClose, 250); return () => clearTimeout(t); } }, [open, onClose]);

  const paise = toPaise(amount);
  const after = target && paise !== null ? target.outstanding - paise : null;

  async function submit(e?: React.FormEvent) {
    e?.preventDefault();
    if (!target) return setError(iPay ? "Choose which debt you are repaying." : "Choose which record the money is for.");
    if (paise === null) return setError("Enter an amount greater than ₹0 (max 2 decimals).");
    if (paise > target.outstanding) return setError(`That is more than the ${formatINR(target.outstanding)} outstanding. Use “Adjust balance” first if the amount really changed.`);
    setBusy(true);
    try {
      await ops.addRepayment(target.id, paise, date, notes);
      if (paise === target.outstanding) celebrate("big");
      toast.success(iPay ? `Repaid ${formatINR(paise)} to ${target.person?.name}` : `Received ${formatINR(paise)} from ${target.person?.name}`);
      setOpen(false);
    } catch (err) {
      setError(err instanceof LedgerError ? err.message : "Could not save. Please try again.");
    } finally { setBusy(false); }
  }

  return (
    <ResponsiveModal
      open={open} onOpenChange={setOpen} title={title}
      description={iPay ? "Money you paid back. Partial payments are kept in history." : "Money someone paid back to you. Partial payments are kept in history."}
      footer={<>
        <EvilButton type="submit" form="repay-form" block size="lg" disabled={busy || !target}>{busy && <Loader2 className="animate-spin" />}{iPay ? "Save repayment" : "Save received amount"}</EvilButton>
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
      </>}
    >
      <form id="repay-form" onSubmit={submit} className="grid grid-cols-1 gap-4" noValidate>
        {!fixed && (
          choices.length === 0 ? (
            <div className="rounded-xl border border-dashed p-4 text-center text-sm text-muted-foreground">
              <p>{iPay ? "You have no outstanding debts to repay." : "Nobody owes you anything right now."}</p>
              <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => { setOpen(false); setTimeout(() => openAdd({ direction }), 280); }}>
                {iPay ? "Add a debt" : "Add money owed to me"}
              </Button>
            </div>
          ) : (
            <Field label={iPay ? "Which debt?" : "Received for which record?"} htmlFor="debt">
              <Select value={debtId || undefined} onValueChange={(v) => { setDebtId(v); setError(""); }}>
                <SelectTrigger id="debt"><SelectValue placeholder="Choose a record" /></SelectTrigger>
                <SelectContent>
                  {choices.map((v) => <SelectItem key={v.id} value={v.id}>{v.person?.name} · {formatINR(v.outstanding)} left · {v.category}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
          )
        )}

        {target && (
          <div className="flex items-center justify-between rounded-xl bg-muted/70 px-4 py-3 text-sm">
            <span className="text-muted-foreground">{target.person?.name} · outstanding</span>
            <Amount paise={target.outstanding} className="font-semibold" />
          </div>
        )}

        <Field label="Amount (₹)" htmlFor="rp-amount" error={error}>
          <div className="relative">
            <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground">₹</span>
            <Input id="rp-amount" inputMode="decimal" autoComplete="off" placeholder="0.00" value={amount} aria-invalid={!!error} className="tabular pl-7 text-lg font-semibold"
              onChange={(e) => { setAmount(e.target.value); setError(""); }} disabled={!target} />
          </div>
          {target && (
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <button type="button" className="rounded-full border px-2.5 py-1 hover:bg-accent" onClick={() => { setAmount(paiseToInput(target.outstanding)); setError(""); }}>Full amount · {formatINR(target.outstanding)}</button>
              {after !== null && after >= 0 && <span>Remaining after: <span className="tabular font-medium text-foreground">{formatINR(after)}</span></span>}
            </div>
          )}
        </Field>

        <Field label="Date" ><DatePicker value={date} onChange={setDate} /></Field>
        <Field label="Notes" htmlFor="rp-notes" optional><Textarea id="rp-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Paid via UPI" /></Field>
      </form>
    </ResponsiveModal>
  );
}
