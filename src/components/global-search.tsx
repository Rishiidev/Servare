"use client";
import { useMemo, useState } from "react";
import { Search, Users } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Amount } from "@/components/common/amount";
import { DirectionBadge, StatusBadge } from "@/components/common/badges";
import { useLedger } from "@/hooks/use-ledger";
import { useUI } from "@/hooks/use-ui";
import { matchesPerson, matchesQuery } from "@/lib/filters";
import { formatDate } from "@/lib/dates";
import { formatINR } from "@/lib/money";

/** Global search across people (name/mobile) and records (name, mobile, amount, description). */
export function GlobalSearch() {
  const { searchOpen, setSearchOpen, openRecord, openPerson, openGullak } = useUI();
  const { people, views, gullaks } = useLedger();
  const [q, setQ] = useState("");
  const query = q.trim();
  const foundPeople = useMemo(() => (query ? people.filter((p) => matchesPerson(p, query)).slice(0, 5) : []), [people, query]);
  const foundGullaks = useMemo(() => (query ? gullaks.filter((g) => g.name.toLowerCase().includes(query.toLowerCase())).slice(0, 5) : []), [gullaks, query]);
  const foundRecords = useMemo(() => (query ? views.filter((v) => matchesQuery(v, query)).sort((a, b) => b.lastActivity - a.lastActivity).slice(0, 20) : []), [views, query]);

  return (
    <Dialog open={searchOpen} onOpenChange={(o) => { setSearchOpen(o); if (!o) setQ(""); }}>
      <DialogContent showClose={false} className="top-[12%] translate-y-0 gap-0 p-0 sm:top-[15%]">
        <DialogTitle className="sr-only">Search</DialogTitle>
        <DialogDescription className="sr-only">Search people and records by name, mobile number, amount or description</DialogDescription>
        <div className="relative border-b p-3">
          <Search className="pointer-events-none absolute top-1/2 left-6 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input autoFocus type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, mobile, amount, description…" aria-label="Search" className="border-0 pl-9 shadow-none focus-visible:ring-0" />
        </div>
        <div className="max-h-[60dvh] overflow-y-auto p-2">
          {!query && <p className="px-3 py-8 text-center text-sm text-muted-foreground">Search people and records, e.g. “Rahul”, “98765”, “500” or “hospital”.</p>}
          {query && !foundPeople.length && !foundRecords.length && !foundGullaks.length && <p className="px-3 py-8 text-center text-sm text-muted-foreground">No matches for “{query}”.</p>}
          {foundPeople.length > 0 && (
            <div className="mb-2">
              <p className="px-3 py-1.5 text-xs font-medium text-muted-foreground">People</p>
              {foundPeople.map((p) => (
                <button key={p.id} type="button" onClick={() => openPerson(p.id)} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-accent">
                  <Users className="size-4 text-muted-foreground" />
                  <span className="font-medium">{p.name}</span>
                  {p.mobile && <span className="ml-auto text-xs text-muted-foreground">{p.mobile}</span>}
                </button>
              ))}
            </div>
          )}
          {foundGullaks.length > 0 && (
            <div className="mb-2">
              <p className="px-3 py-1.5 text-xs font-medium text-muted-foreground">Gullaks</p>
              {foundGullaks.map((g) => (
                <button key={g.id} type="button" onClick={() => openGullak(g.id)} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-accent">
                  <span className="text-lg">{g.emoji}</span><span className="font-medium">{g.name}</span><span className="tabular ml-auto text-xs text-muted-foreground">{formatINR(g.balance)}</span>
                </button>
              ))}
            </div>
          )}
          {foundRecords.length > 0 && (
            <div>
              <p className="px-3 py-1.5 text-xs font-medium text-muted-foreground">Records</p>
              {foundRecords.map((v) => (
                <button key={v.id} type="button" onClick={() => openRecord(v.id)} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-accent">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{v.person?.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{v.description || v.category} · {formatDate(v.dateCreated)}</p>
                    <div className="mt-1 flex gap-1"><DirectionBadge direction={v.direction} /><StatusBadge view={v} /></div>
                  </div>
                  <Amount paise={v.status === "outstanding" || v.status === "partial" ? v.outstanding : v.originalAmount} className="font-semibold" />
                </button>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
