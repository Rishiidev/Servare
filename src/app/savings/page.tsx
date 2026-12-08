"use client";
import { Plus, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/layout/page-header";
import { ModeGate } from "@/components/layout/mode-gate";
import { CountUp } from "@/components/common/count-up";
import { Amount } from "@/components/common/amount";
import { StreakCard } from "@/components/savings/streak-card";
import { QuickStash } from "@/components/savings/quick-stash";
import { GullakCard } from "@/components/savings/gullak-card";
import { useLedger } from "@/hooks/use-ledger";
import { useUI } from "@/hooks/use-ui";

export default function SavingsPage() {
  return <ModeGate need="savings"><Savings /></ModeGate>;
}

function Savings() {
  const { loading, gullaks, savings } = useLedger();
  const { openGullakForm } = useUI();
  return (
    <div className="grid grid-cols-1 gap-4">
      <PageHeader title="Savings" subtitle={`${gullaks.length} gullak${gullaks.length === 1 ? "" : "s"}`} actions={<Button size="icon" aria-label="New gullak" onClick={() => openGullakForm()}><Plus /></Button>} />
      {loading ? <div className="grid gap-3"><Skeleton className="h-32" /><Skeleton className="h-40" /></div> : (
        <>
          <Card className="gap-4 py-6">
            <div className="px-6">
              <p className="text-sm text-muted-foreground">Total saved</p>
              <CountUp paise={savings.saved} className="mt-1 block text-[2.6rem] leading-none font-semibold tracking-tight" />
            </div>
            <div className="grid grid-cols-2 divide-x border-t pt-4">
              <div className="px-6"><p className="flex items-center gap-1.5 text-xs text-muted-foreground"><TrendingUp className="size-3.5 text-owed" />Deposited</p><Amount paise={savings.deposited} className="text-lg font-semibold" /></div>
              <div className="px-6"><p className="text-xs text-muted-foreground">Withdrawn</p><Amount paise={savings.withdrawn} className="text-lg font-semibold" /></div>
            </div>
          </Card>
          <QuickStash />
          <StreakCard />
          {gullaks.length > 0 && (
            <section aria-label="Your gullaks" className="grid grid-cols-1 gap-2.5">
              <h2 className="text-base font-semibold">Your gullaks</h2>
              {gullaks.map((g) => <GullakCard key={g.id} g={g} />)}
              <Button variant="outline" className="border-dashed" onClick={() => openGullakForm()}><Plus />New gullak</Button>
            </section>
          )}
        </>
      )}
    </div>
  );
}
