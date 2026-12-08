"use client";
import { ChevronRight } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Amount } from "@/components/common/amount";
import { useUI } from "@/hooks/use-ui";
import { GULLAK_HUES, soft } from "@/lib/gullak-style";
import type { GullakView } from "@/lib/types";

export function GullakCard({ g }: { g: GullakView }) {
  const { openGullak } = useUI();
  return (
    <button type="button" onClick={() => openGullak(g.id)} className="group w-full rounded-xl border bg-card p-4 text-left shadow-xs transition active:scale-[0.99] hover:border-ring/40">
      <div className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl text-2xl" style={{ background: soft(g.color) }}>{g.emoji}</span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{g.name}</p>
          <p className="text-xs text-muted-foreground">{g.target ? (g.reached ? "Goal reached 🎉" : `${Math.round(g.progress * 100)}% of `) : "No target"}{g.target && !g.reached ? <Amount paise={g.target} /> : null}</p>
        </div>
        <div className="text-right"><Amount paise={g.balance} className="text-base font-semibold" /></div>
        <ChevronRight className="size-4 text-muted-foreground/60 transition group-hover:translate-x-0.5" />
      </div>
      {g.target ? <Progress aria-label={`${g.name} progress`} value={g.progress * 100} className="mt-3 h-1.5" style={{ ["--p" as string]: GULLAK_HUES[g.color] }} /> : null}
    </button>
  );
}
