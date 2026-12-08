"use client";
import { useState } from "react";
import { PiggyBank, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { stashDeposit } from "@/components/savings/actions";
import { useLedger } from "@/hooks/use-ledger";
import { useUI } from "@/hooks/use-ui";
import { GULLAK_HUES } from "@/lib/gullak-style";
import { todayISO } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { LedgerError } from "@/lib/db/ops";

const AMOUNTS = [50, 100, 500, 1000];

/** One-tap saving: pick a gullak, tap an amount, done (with Undo). */
export function QuickStash({ className }: { className?: string }) {
  const { gullaks, streak } = useLedger();
  const { openStash, openGullakForm } = useUI();
  const [pick, setPick] = useState<string | undefined>();
  const g = gullaks.find((x) => x.id === pick) ?? gullaks[0];

  if (!gullaks.length) {
    return (
      <Card className={cn("items-center gap-3 border-dashed py-8 text-center", className)}>
        <PiggyBank className="size-7 text-muted-foreground" />
        <div className="px-6"><p className="font-medium">Start your first gullak</p><p className="mt-1 text-sm text-muted-foreground">Pick a goal, then stash a little whenever you can.</p></div>
        <Button onClick={() => openGullakForm()}><Plus />New gullak</Button>
      </Card>
    );
  }
  return (
    <Card className={cn("gap-3 py-4", className)}>
      <div className="flex items-center justify-between px-4"><p className="text-sm font-semibold">Quick stash</p><button className="text-xs text-muted-foreground underline underline-offset-4" onClick={() => openStash({ gullakId: g.id })}>Custom amount</button></div>
      <div className="-mx-0 flex gap-2 overflow-x-auto px-4 no-scrollbar" role="radiogroup" aria-label="Gullak">
        {gullaks.map((x) => (
          <button key={x.id} role="radio" aria-checked={x.id === g.id} onClick={() => setPick(x.id)} className={cn("flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition active:scale-95", x.id === g.id ? "border-foreground bg-accent font-medium" : "bg-card text-muted-foreground")}>
            <span className="size-2 rounded-full" style={{ background: GULLAK_HUES[x.color] }} />{x.emoji} {x.name}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-4 gap-2 px-4">
        {AMOUNTS.map((a) => (
          <button key={a} type="button" aria-label={`Add ₹${a} to ${g.name}`}
            onClick={async () => { try { await stashDeposit(g, a * 100, todayISO(), streak); } catch (e) { toast.error(e instanceof LedgerError ? e.message : "Could not save."); } }}
            className="rounded-xl border bg-card py-3 text-sm font-semibold shadow-xs transition active:scale-90 active:bg-brand active:text-brand-ink hover:border-ring/50">
            +₹{a}
          </button>
        ))}
      </div>
    </Card>
  );
}
