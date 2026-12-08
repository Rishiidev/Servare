"use client";
import { Amount } from "@/components/common/amount";
import { StatusBadge } from "@/components/common/badges";
import { TxnIcon, cashSign } from "@/components/common/txn-meta";
import { useUI } from "@/hooks/use-ui";
import { formatDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { TXN_LABEL, type DebtView, type Txn } from "@/lib/types";

export function ActivityItem({ txn, view, showStatus = true }: { txn: Txn; view: DebtView; showStatus?: boolean }) {
  const { openRecord } = useUI();
  const sign = cashSign(txn);
  return (
    <button type="button" onClick={() => openRecord(view.id)} className="flex w-full items-center gap-3 px-1 py-3 text-left transition active:bg-accent/60">
      <span className={cn("grid size-10 shrink-0 place-items-center rounded-full", view.direction === "owe" ? "bg-owe-soft text-owe" : "bg-owed-soft text-owed")}>
        <TxnIcon type={txn.type} className="size-[18px]" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate font-medium">{view.person?.name ?? "Unknown"}</span>
          <Amount paise={txn.amount} sign={sign ?? (txn.type === "adjustment" ? (txn.effect === "decrease" ? "−" : "+") : undefined)} className="font-semibold" />
        </div>
        <div className="mt-0.5 flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="truncate">
            {TXN_LABEL[txn.type]} · {view.category} · {formatDate(txn.date)}
          </span>
          {showStatus && <StatusBadge view={view} />}
        </div>
      </div>
    </button>
  );
}
