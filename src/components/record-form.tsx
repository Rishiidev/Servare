"use client";
import { useEffect, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { ArrowDownLeft, ArrowUpRight, Loader2, Sparkles } from "lucide-react";
import { parseQuickEntry } from "@/lib/quick-entry";
import { Button } from "@/components/ui/button";
import { EvilButton } from "@/components/ui/evil-button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ResponsiveModal } from "@/components/common/responsive-modal";
import { Field } from "@/components/common/field";
import { DatePicker } from "@/components/common/date-picker";
import { CategorySelect } from "@/components/common/category-select";
import { useLedger } from "@/hooks/use-ledger";
import { useUI } from "@/hooks/use-ui";
import { ops, LedgerError } from "@/lib/db/ops";
import { isValidISODate, todayISO } from "@/lib/dates";
import { formatINR, paiseToInput, toPaise } from "@/lib/money";
import { matchesPerson } from "@/lib/filters";
import { cn } from "@/lib/utils";
import type { Direction } from "@/lib/types";

const schema = z
  .object({
    name: z.string().trim().min(1, "Enter the person’s name").max(80, "Name is too long"),
    mobile: z.string().trim().refine((v) => !v || /^\+?[0-9][0-9\s-]{5,17}$/.test(v), "Enter a valid mobile number"),
    amount: z.string().refine((v) => toPaise(v) !== null, "Enter an amount greater than ₹0 (max 2 decimals)"),
    direction: z.enum(["owe", "owed"]),
    category: z.string().min(1, "Choose a category"),
    description: z.string().trim().max(200, "Keep it under 200 characters"),
    date: z.string().refine(isValidISODate, "Pick a date"),
    dueDate: z.string().refine((v) => !v || isValidISODate(v), "Invalid date"),
    notes: z.string().max(1000),
  })
  .refine((v) => !v.dueDate || !v.date || v.dueDate >= v.date, { path: ["dueDate"], message: "Due date can’t be before the record date" });
type FormValues = z.infer<typeof schema>;

const DIRS: { value: Direction; label: string; hint: string; icon: typeof ArrowUpRight }[] = [
  { value: "owe", label: "I Owe", hint: "I need to pay back", icon: ArrowUpRight },
  { value: "owed", label: "Owed to Me", hint: "They need to pay me", icon: ArrowDownLeft },
];

/** Add / edit sheet. In edit mode, person, amount & direction are fixed; money changes go through the audited Adjust flow. */
export function RecordFormModal() {
  const { add, edit, closeAdd, closeEdit } = useUI();
  const { views } = useLedger();
  const editing = edit ? views.find((v) => v.id === edit) : undefined;
  const open = !!add || !!editing;
  const close = () => (edit ? closeEdit() : closeAdd());
  // remount form on each open so defaults are fresh
  return open ? <RecordForm key={editing?.id ?? `add-${add?.direction}-${add?.personId}`} onClose={close} /> : null;
}

function RecordForm({ onClose }: { onClose: () => void }) {
  const { add, edit } = useUI();
  const { views, people } = useLedger();
  const editing = edit ? views.find((v) => v.id === edit) : undefined;
  const preset = add?.personId ? people.find((p) => p.id === add.personId) : undefined;
  const [personId, setPersonId] = useState<string | undefined>(preset?.id);
  const [open, setOpen] = useState(true);
  const [busy, setBusy] = useState(false);
  const [quick, setQuick] = useState("");

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: editing
      ? {
          name: editing.person?.name ?? "", mobile: editing.person?.mobile ?? "", amount: paiseToInput(editing.originalAmount), direction: editing.direction,
          category: editing.category, description: editing.description, date: editing.dateCreated, dueDate: editing.dueDate ?? "", notes: editing.notes ?? "",
        }
      : { name: preset?.name ?? add?.name ?? "", mobile: preset?.mobile ?? "", amount: add?.amount ?? "", direction: add?.direction ?? "owe", category: "", description: add?.description ?? "", date: todayISO(), dueDate: "", notes: "" },
  });
  const { register, control, handleSubmit, watch, setValue, formState: { errors } } = form;
  const name = watch("name");
  const date = watch("date");
  const direction = watch("direction");

  useEffect(() => { if (!open) { const t = setTimeout(onClose, 250); return () => clearTimeout(t); } }, [open, onClose]);

  const suggestions = useMemo(() => {
    if (editing || !name.trim() || personId) return [];
    return people.filter((p) => matchesPerson(p, name) && p.name.toLowerCase() !== name.trim().toLowerCase()).slice(0, 4);
  }, [people, name, personId, editing]);
  const exact = !editing && !personId ? people.find((p) => p.name.toLowerCase() === name.trim().toLowerCase()) : undefined;

  async function onSubmit(v: FormValues) {
    setBusy(true);
    try {
      if (editing) {
        await ops.updateRecord(editing.id, { category: v.category, description: v.description, dateCreated: v.date, dueDate: v.dueDate || undefined, notes: v.notes });
        toast.success("Record updated");
      } else {
        const amount = toPaise(v.amount)!;
        await ops.createRecord({ personId: personId ?? exact?.id, name: v.name, mobile: v.mobile || undefined, direction: v.direction, amount, category: v.category, description: v.description, date: v.date, dueDate: v.dueDate || undefined, notes: v.notes });
        toast.success(v.direction === "owe" ? `Added: you owe ${v.name} ${formatINR(amount)}` : `Added: ${v.name} owes you ${formatINR(amount)}`);
      }
      setOpen(false);
    } catch (e) {
      toast.error(e instanceof LedgerError ? e.message : "Could not save the record. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={setOpen}
      title={editing ? "Edit record" : direction === "owe" ? "Add debt" : "Add money owed to me"}
      description={editing ? "Update details. To change the amount, use “Adjust balance” on the record." : "Every record is tracked independently, even for the same person."}
      footer={
        <>
          <EvilButton type="submit" form="record-form" block size="lg" disabled={busy}>{busy && <Loader2 className="animate-spin" />}{editing ? "Save changes" : "Save record"}</EvilButton>
          <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
        </>
      }
    >
      <form id="record-form" onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 gap-4" noValidate>
        {!editing && (
          <div className="grid gap-1.5">
            <div className="relative">
              <Sparkles className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input aria-label="Quick type" autoComplete="off" placeholder="Quick type: “Gave Rahul 500 for lunch”" className="pl-9"
                value={quick} onChange={(e) => {
                  const text = e.target.value; setQuick(text);
                  const q = parseQuickEntry(text);
                  if (q.direction) setValue("direction", q.direction);
                  if (q.name) { setValue("name", q.name, { shouldValidate: true }); setPersonId(undefined); }
                  if (q.amount) setValue("amount", q.amount, { shouldValidate: true });
                  if (q.description) setValue("description", q.description);
                }} />
            </div>
            <p className="text-xs text-muted-foreground">Optional. Type it naturally and we’ll fill the fields below. Parsed on your device.</p>
          </div>
        )}
        <Controller
          control={control}
          name="direction"
          render={({ field }) => (
            <div role="radiogroup" aria-label="Direction" className="grid grid-cols-2 gap-2 rounded-xl bg-muted p-1">
              {DIRS.map((d) => {
                const on = field.value === d.value;
                return (
                  <button
                    key={d.value} type="button" role="radio" aria-checked={on} disabled={!!editing}
                    onClick={() => field.onChange(d.value)}
                    className={cn("flex flex-col items-start rounded-lg px-3 py-2 text-left transition disabled:cursor-not-allowed", on ? "bg-card shadow-sm" : "text-muted-foreground", editing && !on && "opacity-40")}
                  >
                    <span className={cn("flex items-center gap-1.5 text-sm font-semibold", on && (d.value === "owe" ? "text-owe" : "text-owed"))}><d.icon className="size-4" />{d.label}</span>
                    <span className="text-[11px] text-muted-foreground">{d.hint}</span>
                  </button>
                );
              })}
            </div>
          )}
        />

        <Field label="Person’s full name" htmlFor="name" error={errors.name?.message}>
          <Input id="name" autoComplete="off" autoCapitalize="words" placeholder="e.g. Rahul Sharma" disabled={!!editing} aria-invalid={!!errors.name}
            {...register("name", { onChange: () => setPersonId(undefined) })} />
          {suggestions.length > 0 && (
            <div className="flex flex-wrap gap-1.5" aria-label="Existing people">
              {suggestions.map((p) => (
                <button key={p.id} type="button" className="rounded-full border bg-card px-2.5 py-1 text-xs hover:bg-accent"
                  onClick={() => { setPersonId(p.id); setValue("name", p.name, { shouldValidate: true }); if (p.mobile) setValue("mobile", p.mobile); }}>
                  {p.name}{p.mobile ? ` · ${p.mobile.slice(-4)}` : ""}
                </button>
              ))}
            </div>
          )}
          {exact && <p className="text-xs text-muted-foreground">Will be added to existing person {exact.name}.</p>}
        </Field>

        <Field label="Mobile number" htmlFor="mobile" optional error={errors.mobile?.message}>
          <Input id="mobile" type="tel" inputMode="tel" autoComplete="off" placeholder="98765 43210" disabled={!!editing} aria-invalid={!!errors.mobile} {...register("mobile")} />
        </Field>

        <Field label="Amount (₹)" htmlFor="amount" error={errors.amount?.message} hint={editing ? "Amount can’t be edited. Use “Adjust balance” so the change is recorded in the ledger." : undefined}>
          <div className="relative">
            <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground">₹</span>
            <Input id="amount" inputMode="decimal" autoComplete="off" placeholder="0.00" className="tabular pl-7 text-lg font-semibold" disabled={!!editing} aria-invalid={!!errors.amount} {...register("amount")} />
          </div>
        </Field>

        <Field label="Category" htmlFor="category" error={errors.category?.message}>
          <Controller control={control} name="category" render={({ field }) => <CategorySelect id="category" value={field.value} onChange={field.onChange} invalid={!!errors.category} />} />
        </Field>

        <Field label="Description / reason" htmlFor="description" optional error={errors.description?.message}>
          <Input id="description" placeholder="e.g. Helped me during a difficult time" {...register("description")} />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Date" error={errors.date?.message}>
            <Controller control={control} name="date" render={({ field }) => <DatePicker value={field.value} onChange={field.onChange} invalid={!!errors.date} />} />
          </Field>
          <Field label="Due date" optional error={errors.dueDate?.message}>
            <Controller control={control} name="dueDate" render={({ field }) => <DatePicker value={field.value} onChange={field.onChange} clearable placeholder="None" min={date} invalid={!!errors.dueDate} />} />
          </Field>
        </div>

        <Field label="Notes" htmlFor="notes" optional>
          <Textarea id="notes" rows={2} placeholder="Anything else worth remembering" {...register("notes")} />
        </Field>
      </form>
    </ResponsiveModal>
  );
}
