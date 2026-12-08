"use client";
import { CalendarClock, ChevronRight } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Amount } from "@/components/common/amount";
import { DirectionBadge, StatusBadge } from "@/components/common/badges";
import { useUI } from "@/hooks/use-ui";
import { formatDate } from "@/lib/dates";
import { isActive } from "@/lib/ledger";
import { cn } from "@/lib/utils";
import type { DebtView } from "@/lib/types";

/** One independent record (never merged with others, even for the same person). */
export function RecordCard({ v, hidePerson }: { v: DebtView; hidePerson?: boolean }) {
  const { openRecord } = useUI();
  const gross = v.opening + v.increases;
  const closed = !isActive(v.status);
  const paidPct = gross > 0 ? Math.min(100, Math.round(((v.repaid + v.writtenOff) / gross) * 100)) : 0;
  return (
    <button
      type="button"
      onClick={() => openRecord(v.id)}
      className="group w-full rounded-xl border bg-card p-4 text-left shadow-xs transition active:scale-[0.99] hover:border-ring/40"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            {!hidePerson && <span className="truncate font-medium">{v.person?.name ?? "Unknown"}</span>}
            {hidePerson && <span className="truncate font-medium">{v.description || v.category}</span>}
          </div>
          <p className="mt-0.5 truncate text-sm text-muted-foreground">{hidePerson ? v.category : v.description || v.category}</p>
        </div>
        <div className="text-right">
          <Amount paise={closed ? gross : v.outstanding} className={cn("text-base font-semibold", closed && "text-muted-foreground line-through decoration-1")} />
          {!closed && v.repaid > 0 && <p className="tabular text-xs text-muted-foreground">of <Amount paise={gross} /></p>}
        </div>
      </div>
      {v.repaid > 0 && !closed && <Progress value={paidPct} className="mt-3 h-1" indicatorClassName={v.direction === "owe" ? "bg-owe" : "bg-owed"} />}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <DirectionBadge direction={v.direction} />
        <StatusBadge view={v} />
        {!hidePerson && v.description && <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] text-secondary-foreground">{v.category}</span>}
        <span className="ml-auto flex items-center gap-1 text-xs text-muted-foreground">
          {v.dueDate && !closed ? (<><CalendarClock className="size-3" />Due {formatDate(v.dueDate)}</>) : formatDate(v.dateCreated)}
          <ChevronRight className="size-3.5 opacity-50 transition group-hover:translate-x-0.5" />
        </span>
      </div>
    </button>
  );
}
