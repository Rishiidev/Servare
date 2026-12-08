"use client";
import { useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Amount } from "@/components/common/amount";
import { useLedger } from "@/hooks/use-ledger";
import { useUI } from "@/hooks/use-ui";
import { soft } from "@/lib/gullak-style";
import { formatDate } from "@/lib/dates";
import { cn } from "@/lib/utils";

export function SavingsActivity({ limit = 6 }: { limit?: number }) {
  const { gullaks, savingsTxns } = useLedger();
  const { openGullak } = useUI();
  const rows = useMemo(() => {
    const by = new Map(gullaks.map((g) => [g.id, g]));
    return savingsTxns.map((t) => ({ t, g: by.get(t.gullakId)! })).filter((r) => r.g)
      .sort((a, b) => (a.t.date === b.t.date ? b.t.createdAt - a.t.createdAt : a.t.date < b.t.date ? 1 : -1)).slice(0, limit);
  }, [gullaks, savingsTxns, limit]);
  if (!rows.length) return null;
  return (
    <section aria-label="Recent savings" className="grid grid-cols-1 gap-2">
      <h2 className="text-base font-semibold">Recent savings</h2>
      <Card className="gap-0 py-1"><div className="divide-y px-4">
        {rows.map(({ t, g }) => (
          <button key={t.id} onClick={() => openGullak(g.id)} className="flex w-full items-center gap-3 py-3 text-left">
            <span className="grid size-10 shrink-0 place-items-center rounded-full text-lg" style={{ background: soft(g.color) }}>{g.emoji}</span>
            <span className="min-w-0 flex-1"><span className="block truncate font-medium">{g.name}</span><span className="block truncate text-xs text-muted-foreground">{t.type === "deposit" ? "Deposit" : "Withdrawal"} · {formatDate(t.date)}{t.notes ? ` · ${t.notes}` : ""}</span></span>
            <Amount paise={t.amount} sign={t.type === "deposit" ? "+" : "−"} className={cn("font-semibold", t.type === "deposit" && "text-owed")} />
          </button>
        ))}
      </div></Card>
    </section>
  );
}
