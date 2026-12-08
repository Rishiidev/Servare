"use client";
import { useMemo, useState } from "react";
import { ListFilter, Plus, SearchX, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ModeGate } from "@/components/layout/mode-gate";
import { PageHeader } from "@/components/layout/page-header";
import { RecordCard } from "@/components/record-card";
import { Field } from "@/components/common/field";
import { DatePicker } from "@/components/common/date-picker";
import { Amount } from "@/components/common/amount";
import { useLedger } from "@/hooks/use-ledger";
import { useUI } from "@/hooks/use-ui";
import { useIsDesktop } from "@/hooks/use-media";
import { DEFAULT_FILTERS, activeFilterCount, filterRecords, type RecordFilters, type SortKey, type StatusFilter } from "@/lib/filters";

const SORTS: { value: SortKey; label: string }[] = [
  { value: "newest", label: "Newest first" }, { value: "oldest", label: "Oldest first" },
  { value: "highest", label: "Highest amount" }, { value: "lowest", label: "Lowest amount" },
];
const STATUSES: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "Any status" }, { value: "active", label: "Active (unpaid)" }, { value: "outstanding", label: "Outstanding" }, { value: "partial", label: "Partly repaid" },
  { value: "overdue", label: "Overdue" }, { value: "settled", label: "Settled / written off" }, { value: "written_off", label: "Written off only" },
];

export default function RecordsPage() {
  return <ModeGate need="debt"><RecordsPageInner /></ModeGate>;
}

function RecordsPageInner() {
  const { loading, views, categories } = useLedger();
  const { openAdd } = useUI();
  const desktop = useIsDesktop();
  const [f, setF] = useState<RecordFilters>(DEFAULT_FILTERS);
  const [sheet, setSheet] = useState(false);
  const set = (p: Partial<RecordFilters>) => setF((cur) => ({ ...cur, ...p }));
  const results = useMemo(() => filterRecords(views, f), [views, f]);
  const n = activeFilterCount(f);
  const sumOut = results.reduce((a, v) => a + (v.direction === "owe" ? 0 : v.outstanding), 0);
  const sumOwe = results.reduce((a, v) => a + (v.direction === "owe" ? v.outstanding : 0), 0);

  return (
    <div className="grid grid-cols-1 gap-4">
      <PageHeader title="Records" subtitle={`${views.length} total`} actions={<Button size="icon" aria-label="Add record" onClick={() => openAdd()}><Plus /></Button>} />

      <div className="flex gap-2">
        <Input type="search" value={f.query} onChange={(e) => set({ query: e.target.value })} placeholder="Search name, mobile, amount, reason" aria-label="Search records" />
        <Button variant="outline" size="icon" aria-label="Filters and sorting" onClick={() => setSheet(true)} className="relative">
          <ListFilter />
          {n > 0 && <span className="absolute -top-1 -right-1 grid size-4 place-items-center rounded-full bg-primary text-[10px] text-primary-foreground">{n}</span>}
        </Button>
      </div>

      <Tabs value={f.direction} onValueChange={(v) => set({ direction: v as RecordFilters["direction"] })}>
        <TabsList aria-label="Direction">
          <TabsTrigger value="all">All</TabsTrigger><TabsTrigger value="owe">I Owe</TabsTrigger><TabsTrigger value="owed">Owed to Me</TabsTrigger>
        </TabsList>
      </Tabs>

      {n > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {f.category !== "all" && <Chip onClear={() => set({ category: "all" })}>{f.category}</Chip>}
          {f.status !== "all" && <Chip onClear={() => set({ status: "all" })}>{STATUSES.find((s) => s.value === f.status)?.label}</Chip>}
          {f.from && <Chip onClear={() => set({ from: undefined })}>From {f.from}</Chip>}
          {f.to && <Chip onClear={() => set({ to: undefined })}>To {f.to}</Chip>}
          {f.sort !== "newest" && <Chip onClear={() => set({ sort: "newest" })}>{SORTS.find((s) => s.value === f.sort)?.label}</Chip>}
          <button className="text-xs text-muted-foreground underline underline-offset-4" onClick={() => setF({ ...DEFAULT_FILTERS, query: f.query, direction: f.direction })}>Clear all</button>
        </div>
      )}

      {!loading && results.length > 0 && (
        <p className="flex justify-between text-xs text-muted-foreground">
          <span>{results.length} record{results.length === 1 ? "" : "s"}</span>
          <span className="tabular">Outstanding: I owe <Amount paise={sumOwe} /> · owed to me <Amount paise={sumOut} /></span>
        </p>
      )}

      {loading ? <div className="grid grid-cols-1 gap-3"><Skeleton className="h-28" /><Skeleton className="h-28" /></div> : results.length === 0 ? (
        <div className="grid place-items-center gap-3 rounded-xl border border-dashed py-14 text-center">
          <SearchX className="size-6 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">{views.length === 0 ? "No records yet." : "No records match your search or filters."}</p>
          {views.length === 0 ? <Button onClick={() => openAdd()}><Plus />Add your first record</Button> : <Button variant="outline" size="sm" onClick={() => setF(DEFAULT_FILTERS)}>Reset filters</Button>}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2.5">{results.map((v) => <RecordCard key={v.id} v={v} />)}</div>
      )}

      <Sheet open={sheet} onOpenChange={setSheet}>
        <SheetContent side={desktop ? "right" : "bottom"} className="max-h-[92dvh] md:max-h-none">
          <SheetHeader><SheetTitle>Filter &amp; sort</SheetTitle><SheetDescription>Narrow down your records.</SheetDescription></SheetHeader>
          <div className="grid grid-cols-1 gap-4 overflow-y-auto px-5 pb-2">
            <Field label="Status" htmlFor="f-status">
              <Select value={f.status} onValueChange={(v) => set({ status: v as StatusFilter })}>
                <SelectTrigger id="f-status"><SelectValue /></SelectTrigger>
                <SelectContent>{STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
            <Field label="Category" htmlFor="f-cat">
              <Select value={f.category} onValueChange={(v) => set({ category: v })}>
                <SelectTrigger id="f-cat"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="all">All categories</SelectItem>{categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="From date"><DatePicker value={f.from ?? ""} onChange={(v) => set({ from: v || undefined })} clearable placeholder="Any" /></Field>
              <Field label="To date"><DatePicker value={f.to ?? ""} onChange={(v) => set({ to: v || undefined })} clearable placeholder="Any" min={f.from} /></Field>
            </div>
            <Field label="Sort by" htmlFor="f-sort">
              <Select value={f.sort} onValueChange={(v) => set({ sort: v as SortKey })}>
                <SelectTrigger id="f-sort"><SelectValue /></SelectTrigger>
                <SelectContent>{SORTS.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
          </div>
          <SheetFooter className="pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
            <Button size="lg" onClick={() => setSheet(false)}>Show {results.length} record{results.length === 1 ? "" : "s"}</Button>
            <Button variant="ghost" onClick={() => setF({ ...DEFAULT_FILTERS, query: f.query })}>Reset</Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}

function Chip({ children, onClear }: { children: React.ReactNode; onClear: () => void }) {
  return <Badge variant="secondary" className="gap-1 py-1 pr-1 pl-2.5 text-xs">{children}<button aria-label="Remove filter" onClick={onClear} className="rounded-full p-0.5 hover:bg-background/60"><X className="size-3" /></button></Badge>;
}
