"use client";
import Link from "next/link";
import { PiggyBank } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CountUp } from "@/components/common/count-up";
import { StreakCard } from "@/components/savings/streak-card";
import { QuickStash } from "@/components/savings/quick-stash";
import { GullakCard } from "@/components/savings/gullak-card";
import { useLedger } from "@/hooks/use-ledger";
import { useUI } from "@/hooks/use-ui";

/** Savings summary used on the Home screen. */
export function SavingsOverview({ compact }: { compact?: boolean }) {
  const { savings, gullaks, loading } = useLedger();
  const { openStash } = useUI();
  if (loading) return null;
  const top = gullaks.slice(0, compact ? 2 : 3);
  return (
    <section aria-label="Savings" className="grid grid-cols-1 gap-3">
      <Card className="gap-1 overflow-hidden py-5">
        <div className="flex items-start justify-between px-6">
          <div>
            <p className="flex items-center gap-1.5 text-sm text-muted-foreground"><PiggyBank className="size-4" />Total saved</p>
            <CountUp paise={savings.saved} className="mt-1 block text-[2.4rem] leading-none font-semibold tracking-tight" />
            <p data-testid="saved-total" className="sr-only">{savings.saved}</p>
          </div>
          <Button size="sm" variant="secondary" onClick={() => openStash()}>Add</Button>
        </div>
        <p className="px-6 text-xs text-muted-foreground">{gullaks.length} gullak{gullaks.length === 1 ? "" : "s"}</p>
      </Card>
      <QuickStash />
      <StreakCard />
      {top.length > 0 && (
        <div className="grid grid-cols-1 gap-2.5">
          <div className="flex items-center justify-between"><h2 className="text-base font-semibold">Gullaks</h2><Button asChild variant="link" size="sm" className="h-auto p-0"><Link prefetch={false} href="/savings">See all</Link></Button></div>
          {top.map((g) => <GullakCard key={g.id} g={g} />)}
        </div>
      )}
    </section>
  );
}
