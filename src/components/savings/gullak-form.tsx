"use client";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Check, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { EvilButton } from "@/components/ui/evil-button";
import { ResponsiveModal } from "@/components/common/responsive-modal";
import { Field } from "@/components/common/field";
import { DatePicker } from "@/components/common/date-picker";
import { useLedger } from "@/hooks/use-ledger";
import { useUI } from "@/hooks/use-ui";
import { ops, LedgerError } from "@/lib/db/ops";
import { GULLAK_EMOJIS, GULLAK_HUES, GULLAK_IDEAS } from "@/lib/gullak-style";
import { isValidISODate, todayISO, toISODate } from "@/lib/dates";
import { addDays } from "date-fns";
import { paiseToInput, toPaise } from "@/lib/money";
import { celebrate } from "@/lib/feedback";
import { cn } from "@/lib/utils";
import { GULLAK_COLORS } from "@/lib/types";

const schema = z.object({
  name: z.string().trim().min(1, "Give your gullak a name").max(40, "Keep it under 40 characters"),
  emoji: z.string().min(1),
  color: z.enum(GULLAK_COLORS),
  target: z.string().refine((v) => !v || toPaise(v) !== null, "Enter an amount greater than ₹0"),
  targetDate: z.string().refine((v) => !v || isValidISODate(v), "Invalid date"),
  opening: z.string().refine((v) => !v || toPaise(v) !== null, "Enter an amount greater than ₹0"),
  notes: z.string().max(500),
});
type V = z.infer<typeof schema>;

export function GullakFormModal() {
  const { gullakForm, closeGullakForm } = useUI();
  return gullakForm ? <GullakForm key={gullakForm.id ?? "new"} onClose={closeGullakForm} /> : null;
}

function GullakForm({ onClose }: { onClose: () => void }) {
  const { gullakForm, openGullak } = useUI();
  const { gullaks } = useLedger();
  const editing = gullakForm?.id ? gullaks.find((g) => g.id === gullakForm.id) : undefined;
  const [open, setOpen] = useState(true);
  const [busy, setBusy] = useState(false);
  const { register, control, handleSubmit, setValue, formState: { errors } } = useForm<V>({
    resolver: zodResolver(schema),
    defaultValues: editing
      ? { name: editing.name, emoji: editing.emoji, color: editing.color, target: editing.target ? paiseToInput(editing.target) : "", targetDate: editing.targetDate ?? "", opening: "", notes: editing.notes ?? "" }
      : { name: gullakForm?.prefill?.name ?? "", emoji: "🐷", color: "lime", target: gullakForm?.prefill?.target ?? "", targetDate: gullakForm?.prefill?.days ? toISODate(addDays(new Date(), gullakForm.prefill.days)) : "", opening: "", notes: "" },
  });
  useEffect(() => { if (!open) { const t = setTimeout(onClose, 250); return () => clearTimeout(t); } }, [open, onClose]);

  async function onSubmit(v: V) {
    setBusy(true);
    try {
      const target = v.target ? toPaise(v.target)! : undefined;
      if (editing) {
        await ops.updateGullak(editing.id, { name: v.name, emoji: v.emoji, color: v.color, target, targetDate: v.targetDate || undefined, notes: v.notes });
        toast.success("Gullak updated");
      } else {
        const id = await ops.createGullak({ name: v.name, emoji: v.emoji, color: v.color, target, targetDate: v.targetDate || undefined, notes: v.notes, opening: v.opening ? toPaise(v.opening)! : undefined, date: todayISO() });
        celebrate("small");
        toast.success(`${v.emoji} ${v.name} is ready. Start stashing!`);
        setTimeout(() => openGullak(id), 300);
      }
      setOpen(false);
    } catch (e) {
      toast.error(e instanceof LedgerError ? e.message : "Could not save. Please try again.");
    } finally { setBusy(false); }
  }

  return (
    <ResponsiveModal
      open={open} onOpenChange={setOpen} title={editing ? "Edit gullak" : "New gullak"}
      description={editing ? "Update the name, look or target. Your balance comes from your deposits and withdrawals." : "A gullak is a savings pot. Add a target to watch it fill up."}
      footer={<>
        <EvilButton type="submit" form="gullak-form" block size="lg" disabled={busy}>{busy && <Loader2 className="animate-spin" />}{editing ? "Save changes" : "Create gullak"}</EvilButton>
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
      </>}
    >
      <form id="gullak-form" onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 gap-4" noValidate>
        {!editing && (
          <div className="flex flex-wrap gap-1.5" aria-label="Ideas">
            {GULLAK_IDEAS.map((i) => (
              <button key={i.name} type="button" className="rounded-full border bg-card px-3 py-1.5 text-xs hover:bg-accent" onClick={() => { setValue("name", i.name, { shouldValidate: true }); setValue("emoji", i.emoji); setValue("color", i.color); }}>{i.emoji} {i.name}</button>
            ))}
          </div>
        )}
        <Field label="Name" htmlFor="g-name" error={errors.name?.message}>
          <Input id="g-name" autoComplete="off" placeholder="e.g. Goa trip" aria-invalid={!!errors.name} {...register("name")} />
        </Field>
        <Field label="Icon">
          <Controller control={control} name="emoji" render={({ field }) => (
            <div role="radiogroup" aria-label="Icon" className="grid grid-cols-8 gap-1.5">
              {GULLAK_EMOJIS.map((e) => (
                <button key={e} type="button" role="radio" aria-checked={field.value === e} onClick={() => field.onChange(e)} className={cn("grid aspect-square place-items-center rounded-xl border text-xl transition active:scale-90", field.value === e ? "border-foreground bg-accent" : "bg-card")}>{e}</button>
              ))}
            </div>
          )} />
        </Field>
        <Field label="Colour">
          <Controller control={control} name="color" render={({ field }) => (
            <div role="radiogroup" aria-label="Colour" className="flex gap-2.5">
              {GULLAK_COLORS.map((c) => (
                <button key={c} type="button" role="radio" aria-label={c} aria-checked={field.value === c} onClick={() => field.onChange(c)} className="grid size-9 place-items-center rounded-full ring-offset-2 ring-offset-background transition active:scale-90 aria-checked:ring-2 aria-checked:ring-foreground" style={{ background: GULLAK_HUES[c] }}>
                  {field.value === c && <Check className="size-4 text-black/70" />}
                </button>
              ))}
            </div>
          )} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Target (₹)" htmlFor="g-target" optional error={errors.target?.message}>
            <Input id="g-target" inputMode="decimal" autoComplete="off" placeholder="25000" className="tabular" aria-invalid={!!errors.target} {...register("target")} />
          </Field>
          <Field label="Target date" optional error={errors.targetDate?.message}>
            <Controller control={control} name="targetDate" render={({ field }) => <DatePicker value={field.value} onChange={field.onChange} clearable placeholder="None" min={todayISO()} />} />
          </Field>
        </div>
        {!editing && (
          <Field label="Already saved (₹)" htmlFor="g-open" optional error={errors.opening?.message} hint="Recorded as your first deposit.">
            <Input id="g-open" inputMode="decimal" autoComplete="off" placeholder="0" className="tabular" aria-invalid={!!errors.opening} {...register("opening")} />
          </Field>
        )}
        <Field label="Notes" htmlFor="g-notes" optional><Textarea id="g-notes" rows={2} {...register("notes")} /></Field>
      </form>
    </ResponsiveModal>
  );
}
