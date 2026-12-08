"use client";
import { Amount } from "@/components/common/amount";
import { TxnIcon, cashSign } from "@/components/common/txn-meta";
import { formatDate, formatTimestamp } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { TXN_LABEL, type Direction, type Txn } from "@/lib/types";

export function TxnTimeline({ txns, direction }: { txns: Txn[]; direction: Direction }) {
  if (!txns.length) return <p className="py-6 text-center text-sm text-muted-foreground">No ledger entries yet.</p>;
  return (
    <ol className="relative grid gap-0">
      {txns.map((t, i) => {
        const sign = cashSign(t) ?? (t.type === "adjustment" ? (t.effect === "decrease" ? "−" : "+") : undefined);
        return (
          <li key={t.id} className="relative flex gap-3 pb-5 last:pb-0">
            {i < txns.length - 1 && <span aria-hidden className="absolute top-9 bottom-0 left-[17px] w-px bg-border" />}
            <span className={cn("z-10 grid size-9 shrink-0 place-items-center rounded-full", direction === "owe" ? "bg-owe-soft text-owe" : "bg-owed-soft text-owed")}>
              <TxnIcon type={t.type} className="size-4" />
            </span>
            <div className="min-w-0 flex-1 pt-0.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-medium">{TXN_LABEL[t.type]}{t.type === "adjustment" && t.effect ? ` (${t.effect})` : ""}</span>
                <Amount paise={t.amount} sign={sign} className="text-sm font-semibold" />
              </div>
              <p className="text-xs text-muted-foreground">{formatDate(t.date)} · logged {formatTimestamp(t.createdAt)}</p>
              {t.notes && <p className="mt-1 text-sm break-words text-foreground/80">{t.notes}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
