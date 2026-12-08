"use client";
import { useMemo, useState } from "react";
import { ChevronRight, UserPlus, UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ModeGate } from "@/components/layout/mode-gate";
import { PageHeader } from "@/components/layout/page-header";
import { Amount } from "@/components/common/amount";
import { PersonFormModal } from "@/components/person-profile";
import { useLedger } from "@/hooks/use-ledger";
import { useUI } from "@/hooks/use-ui";
import { matchesPerson } from "@/lib/filters";
import { personStats } from "@/lib/ledger";

export default function PeoplePage() {
  return <ModeGate need="debt"><PeoplePageInner /></ModeGate>;
}

function PeoplePageInner() {
  const { loading, people, views } = useLedger();
  const { openPerson } = useUI();
  const [q, setQ] = useState("");
  const [adding, setAdding] = useState(false);

  const rows = useMemo(() => {
    const byPerson = new Map<string, typeof views>();
    for (const v of views) (byPerson.get(v.personId) ?? byPerson.set(v.personId, []).get(v.personId)!).push(v);
    return people
      .filter((p) => matchesPerson(p, q))
      .map((p) => ({ p, s: personStats(byPerson.get(p.id) ?? []) }))
      .sort((a, b) => b.s.oweOutstanding + b.s.owedOutstanding - (a.s.oweOutstanding + a.s.owedOutstanding) || a.p.name.localeCompare(b.p.name));
  }, [people, views, q]);

  return (
    <div className="grid grid-cols-1 gap-4">
      <PageHeader title="People" subtitle={`${people.length} ${people.length === 1 ? "person" : "people"}`} actions={<Button size="icon" aria-label="Add person" onClick={() => setAdding(true)}><UserPlus /></Button>} />
      <Input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or mobile number" aria-label="Search people" />

      {loading ? <Skeleton className="h-48" /> : rows.length === 0 ? (
        <div className="grid place-items-center gap-3 rounded-xl border border-dashed py-14 text-center">
          <UsersRound className="size-6 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">{people.length === 0 ? "People are added automatically with each record, or add one here." : "Nobody matches your search."}</p>
          {people.length === 0 && <Button onClick={() => setAdding(true)}><UserPlus />Add a person</Button>}
        </div>
      ) : (
        <Card className="gap-0 py-1">
          <ul className="divide-y px-2">
            {rows.map(({ p, s }) => (
              <li key={p.id}>
                <button type="button" onClick={() => openPerson(p.id)} className="flex w-full items-center gap-3 rounded-lg px-2 py-3 text-left transition active:bg-accent/60">
                  <span className="grid size-11 shrink-0 place-items-center rounded-full bg-secondary font-semibold">{p.name.trim().charAt(0).toUpperCase()}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{p.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">{p.mobile ?? "No mobile"} · {s.records} record{s.records === 1 ? "" : "s"}</span>
                  </span>
                  <span className="grid grid-cols-1 gap-0.5 text-right text-xs">
                    {s.oweOutstanding > 0 && <span className="text-owe">I owe <Amount paise={s.oweOutstanding} className="font-semibold" /></span>}
                    {s.owedOutstanding > 0 && <span className="text-owed">Owes me <Amount paise={s.owedOutstanding} className="font-semibold" /></span>}
                    {s.oweOutstanding === 0 && s.owedOutstanding === 0 && <span className="text-muted-foreground">All clear</span>}
                  </span>
                  <ChevronRight className="size-4 text-muted-foreground/60" />
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <PersonFormModal key={String(adding)} open={adding} onOpenChange={setAdding} />
    </div>
  );
}
