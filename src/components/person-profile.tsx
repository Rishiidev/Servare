"use client";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Loader2, Pencil, Phone, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Amount } from "@/components/common/amount";
import { DetailSheet } from "@/components/common/detail-sheet";
import { ResponsiveModal } from "@/components/common/responsive-modal";
import { Field } from "@/components/common/field";
import { RecordCard } from "@/components/record-card";
import { ActivityItem } from "@/components/activity-item";
import { useLedger } from "@/hooks/use-ledger";
import { useUI } from "@/hooks/use-ui";
import { ops, LedgerError } from "@/lib/db/ops";
import { compareTxnDesc, isActive, personStats } from "@/lib/ledger";
import { cn } from "@/lib/utils";
import type { Person } from "@/lib/types";

export function PersonProfile() {
  const { personId, closePerson, openAdd } = useUI();
  const { people, views } = useLedger();
  const person = personId ? people.find((p) => p.id === personId) : undefined;
  const [last, setLast] = useState<Person | undefined>(person);
  if (person && person !== last) setLast(person);
  const p = person ?? last;
  const [editOpen, setEditOpen] = useState(false);
  const [delOpen, setDelOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const mine = useMemo(() => (p ? views.filter((v) => v.personId === p.id) : []), [views, p]);
  const stats = useMemo(() => personStats(mine), [mine]);
  const history = useMemo(() => mine.flatMap((v) => v.txns.map((t) => ({ txn: t, view: v }))).sort((a, b) => compareTxnDesc(a.txn, b.txn)), [mine]);
  if (!p) return null;
  const active = mine.filter((v) => isActive(v.status));
  const closed = mine.filter((v) => !isActive(v.status));

  async function del() {
    setBusy(true);
    try { await ops.deletePerson(p!.id); toast.success(`${p!.name} and ${mine.length} record${mine.length === 1 ? "" : "s"} deleted`); setDelOpen(false); closePerson(); }
    catch { toast.error("Could not delete. Nothing was changed."); } finally { setBusy(false); }
  }

  return (
    <>
      <DetailSheet
        open={!!person} onOpenChange={(o) => !o && closePerson()} title={p.name} description="Person profile, balances and full transaction history"
        header={
          <div className="flex items-center gap-3 pt-1">
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-secondary text-lg font-semibold">{p.name.trim().charAt(0).toUpperCase()}</span>
            <div className="min-w-0">
              <h2 className="truncate text-lg font-semibold">{p.name}</h2>
              {p.mobile ? <a href={`tel:${p.mobile}`} className="inline-flex items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:underline"><Phone className="size-3.5" />{p.mobile}</a> : <p className="text-sm text-muted-foreground">No mobile number</p>}
            </div>
          </div>
        }
      >
        <div className="grid grid-cols-1 gap-5">
          <div className="grid grid-cols-2 gap-2">
            <Tile label="I owe them" paise={stats.oweOutstanding} tone="owe" />
            <Tile label="They owe me" paise={stats.owedOutstanding} tone="owed" />
            <Tile label="Total repayments" paise={stats.repaid} sub="I paid back" />
            <Tile label="Total received" paise={stats.received} sub="They paid me" />
          </div>
          <p className="-mt-2 text-xs text-muted-foreground">These two balances are kept separate and never netted against each other.</p>

          <div className="grid grid-cols-3 gap-2">
            <Button className="col-span-3" onClick={() => openAdd({ personId: p.id })}><Plus />Add record for {p.name.split(" ")[0]}</Button>
            <Button variant="outline" size="sm" className="col-span-2" onClick={() => setEditOpen(true)}><Pencil />Edit contact</Button>
            <Button variant="outline" size="sm" className="text-destructive hover:text-destructive" onClick={() => setDelOpen(true)}><Trash2 />Delete</Button>
          </div>
          {p.notes && <p className="rounded-xl bg-muted/60 p-3 text-sm whitespace-pre-wrap">{p.notes}</p>}
          <Separator />

          <Tabs defaultValue="records">
            <TabsList>
              <TabsTrigger value="records">Records ({mine.length})</TabsTrigger>
              <TabsTrigger value="history">History ({history.length})</TabsTrigger>
            </TabsList>
            <TabsContent value="records" className="grid grid-cols-1 gap-2.5">
              {mine.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">No records with {p.name} yet.</p>}
              {active.length > 0 && <p className="mt-1 text-xs font-medium text-muted-foreground">Active</p>}
              {active.map((v) => <RecordCard key={v.id} v={v} hidePerson />)}
              {closed.length > 0 && <p className="mt-3 text-xs font-medium text-muted-foreground">Settled &amp; written off</p>}
              {closed.map((v) => <RecordCard key={v.id} v={v} hidePerson />)}
            </TabsContent>
            <TabsContent value="history" className="divide-y">
              {history.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">No transactions yet.</p>}
              {history.map(({ txn, view }) => <ActivityItem key={txn.id} txn={txn} view={view} showStatus={false} />)}
            </TabsContent>
          </Tabs>
        </div>
      </DetailSheet>

      <PersonFormModal key={p.id + String(editOpen)} open={editOpen} onOpenChange={setEditOpen} person={p} />

      <AlertDialog open={delOpen} onOpenChange={setDelOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {p.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes {p.name}, {mine.length} record{mine.length === 1 ? "" : "s"} and {history.length} ledger {history.length === 1 ? "entry" : "entries"}. This can’t be undone, so export a backup first if unsure.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={busy} className="bg-destructive-solid text-white hover:bg-destructive-solid/90" onClick={(e) => { e.preventDefault(); void del(); }}>Delete everything</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function Tile({ label, paise, tone, sub }: { label: string; paise: number; tone?: "owe" | "owed"; sub?: string }) {
  return (
    <div className="rounded-xl border bg-card px-3.5 py-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <Amount paise={paise} className={cn("text-lg font-semibold", paise > 0 && tone === "owe" && "text-owe", paise > 0 && tone === "owed" && "text-owed")} />
      {sub && <p className="text-[11px] text-muted-foreground">{sub}</p>}
    </div>
  );
}

/** Create or edit a person's contact details. */
export function PersonFormModal({ open, onOpenChange, person }: { open: boolean; onOpenChange: (o: boolean) => void; person?: Person }) {
  const [name, setName] = useState(person?.name ?? "");
  const [mobile, setMobile] = useState(person?.mobile ?? "");
  const [notes, setNotes] = useState(person?.notes ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setError("Enter the person’s name.");
    if (mobile.trim() && !/^\+?[0-9][0-9\s-]{5,17}$/.test(mobile.trim())) return setError("Enter a valid mobile number.");
    setBusy(true);
    try {
      if (person) await ops.updatePerson(person.id, { name, mobile, notes });
      else await ops.createPerson({ name, mobile, notes });
      toast.success(person ? "Contact updated" : "Person added");
      onOpenChange(false);
    } catch (err) { setError(err instanceof LedgerError ? err.message : "Could not save."); } finally { setBusy(false); }
  }
  return (
    <ResponsiveModal open={open} onOpenChange={onOpenChange} title={person ? "Edit contact" : "Add person"} description="Name and mobile are used for searching."
      footer={<><Button type="submit" form="person-form" size="lg" disabled={busy}>{busy && <Loader2 className="animate-spin" />}Save</Button><Button variant="ghost" type="button" onClick={() => onOpenChange(false)}>Cancel</Button></>}>
      <form id="person-form" onSubmit={submit} className="grid grid-cols-1 gap-4" noValidate>
        <Field label="Full name" htmlFor="pf-name" error={error}><Input id="pf-name" value={name} autoCapitalize="words" autoComplete="off" onChange={(e) => { setName(e.target.value); setError(""); }} aria-invalid={!!error} /></Field>
        <Field label="Mobile number" htmlFor="pf-mobile" optional><Input id="pf-mobile" type="tel" inputMode="tel" autoComplete="off" value={mobile} onChange={(e) => { setMobile(e.target.value); setError(""); }} /></Field>
        <Field label="Notes" htmlFor="pf-notes" optional><Textarea id="pf-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
      </form>
    </ResponsiveModal>
  );
}
