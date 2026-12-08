"use client";
import { Flame } from "lucide-react";
import { Card } from "@/components/ui/card";
import { useLedger } from "@/hooks/use-ledger";
import { cn } from "@/lib/utils";

/** Daily saving streak with the last 7 days as dots. */
export function StreakCard({ className }: { className?: string }) {
  const { streak, savingsTxns } = useLedger();
  if (!savingsTxns.length) return null;
  const { current, best, depositedToday, last7 } = streak;
  return (
    <Card className={cn("gap-3 py-4", className)}>
      <div className="flex items-center gap-3 px-4">
        <span className={cn("grid size-11 place-items-center rounded-full", current > 0 ? "bg-amber-400/20 text-amber-500" : "bg-muted text-muted-foreground")}>
          <Flame className={cn("size-6", current > 0 && depositedToday && "animate-flame fill-amber-400")} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="tabular text-lg leading-tight font-semibold" data-testid="streak">{current} day{current === 1 ? "" : "s"} streak</p>
          <p className="text-xs text-muted-foreground">{depositedToday ? "Today’s done. See you tomorrow!" : current > 0 ? "Save anything today to keep it alive" : "Save today to start a streak"}{best > current ? ` · best ${best}` : ""}</p>
        </div>
      </div>
      <div className="flex justify-between px-5" aria-label="Last 7 days">
        {last7.map((d, i) => (
          <div key={d.date} className="grid justify-items-center gap-1">
            <span role="img" className={cn("size-6 rounded-full border transition", d.hit ? "border-transparent bg-brand" : "bg-muted/60", i === 6 && !d.hit && "border-dashed border-muted-foreground/50")} aria-label={`${d.date} ${d.hit ? "saved" : "no deposit"}`} />
            <span className="text-[10px] text-muted-foreground">{d.label}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}
