"use client";
import { useMemo, useState } from "react";
import { isToday, isYesterday } from "date-fns";
import { Download, ScrollText } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ModeGate } from "@/components/layout/mode-gate";
import { PageHeader } from "@/components/layout/page-header";
import { ActivityItem } from "@/components/activity-item";
import { useLedger } from "@/hooks/use-ledger";
import { compareTxnDesc } from "@/lib/ledger";
import { matchesQuery } from "@/lib/filters";
import { buildTransactionsCsv } from "@/lib/csv";
import { downloadText } from "@/lib/download";
import { formatDateLong, fromISODate } from "@/lib/dates";
import { TXN_LABEL, type TxnType } from "@/lib/types";

const PAGE = 40;

function dayLabel(iso: string) {
  const d = fromISODate(iso);
  if (d && isToday(d)) return "Today";
  if (d && isYesterday(d)) return "Yesterday";
  return formatDateLong(iso);
}

export default function ActivityPage() {
  return <ModeGate need="debt"><ActivityPageInner /></ModeGate>;
}

function ActivityPageInner() {
  const { loading, views, txns } = useLedger();
  const [q, setQ] = useState("");
  const [type, setType] = useState<TxnType | "all">("all");
  const [dir, setDir] = useState<"all" | "owe" | "owed">("all");
  const [limit, setLimit] = useState(PAGE);

  const rows = useMemo(() => {
    const byDebt = new Map(views.map((v) => [v.id, v]));
    return txns
      .map((t) => ({ txn: t, view: byDebt.get(t.debtId)! }))
      .filter(({ txn, view }) => view && (type === "all" || txn.type === type) && (dir === "all" || view.direction === dir) && (matchesQuery(view, q) || (!!q && !!txn.notes?.toLowerCase().includes(q.trim().toLowerCase()))))
      .sort((a, b) => compareTxnDesc(a.txn, b.txn));
  }, [txns, views, q, type, dir]);

  const groups = useMemo(() => {
    const out: { date: string; items: typeof rows }[] = [];
    for (const r of rows.slice(0, limit)) {
      const last = out[out.length - 1];
      if (last && last.date === r.txn.date) last.items.push(r); else out.push({ date: r.txn.date, items: [r] });
    }
    return out;
  }, [rows, limit]);

  return (
    <div className="grid grid-cols-1 gap-4">
      <PageHeader title="Activity" subtitle="Complete transaction ledger"
        actions={<Button variant="outline" size="icon" aria-label="Export transactions as CSV" disabled={!txns.length} onClick={() => { downloadText(`ledger-transactions-${new Date().toISOString().slice(0, 10)}.csv`, "﻿" + buildTransactionsCsv(views), "text/csv;charset=utf-8"); toast.success("Transactions exported as CSV"); }}><Download /></Button>} />

      <Input type="search" value={q} onChange={(e) => { setQ(e.target.value); setLimit(PAGE); }} placeholder="Search person, amount, notes…" aria-label="Search activity" />
      <div className="grid grid-cols-2 gap-2">
        <Select value={type} onValueChange={(v) => { setType(v as TxnType | "all"); setLimit(PAGE); }}>
          <SelectTrigger aria-label="Transaction type"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">All types</SelectItem>{(Object.keys(TXN_LABEL) as TxnType[]).map((t) => <SelectItem key={t} value={t}>{TXN_LABEL[t]}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={dir} onValueChange={(v) => { setDir(v as typeof dir); setLimit(PAGE); }}>
          <SelectTrigger aria-label="Direction"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">Both directions</SelectItem><SelectItem value="owe">I Owe</SelectItem><SelectItem value="owed">Owed to Me</SelectItem></SelectContent>
        </Select>
      </div>

      {loading ? <Skeleton className="h-64" /> : rows.length === 0 ? (
        <div className="grid place-items-center gap-2 rounded-xl border border-dashed py-14 text-center">
          <ScrollText className="size-6 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">{txns.length === 0 ? "Every borrowing, repayment and write-off will appear here." : "No entries match your filters."}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {groups.map((g) => (
            <section key={g.date} aria-label={dayLabel(g.date)}>
              <h2 className="mb-1.5 px-1 text-xs font-medium text-muted-foreground">{dayLabel(g.date)}</h2>
              <Card className="gap-0 py-1"><div className="divide-y px-4">{g.items.map(({ txn, view }) => <ActivityItem key={txn.id} txn={txn} view={view} />)}</div></Card>
            </section>
          ))}
          {rows.length > limit && <Button variant="outline" onClick={() => setLimit(limit + PAGE)}>Show more ({rows.length - limit} left)</Button>}
        </div>
      )}
    </div>
  );
}
