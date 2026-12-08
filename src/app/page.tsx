"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, ChartNoAxesCombined, HandCoins, Sparkles, TrendingDown, TrendingUp, Undo2 } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Amount } from "@/components/common/amount";
import { PageHeader } from "@/components/layout/page-header";
import { BackupReminder } from "@/components/home/backup-reminder";
import { ActivityItem } from "@/components/activity-item";
import { useLedger } from "@/hooks/use-ledger";
import { useUI } from "@/hooks/use-ui";
import { compareTxnDesc } from "@/lib/ledger";
import { loadDemoData } from "@/lib/db/demo";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type F = "all" | "owe" | "owed" | "settled" | "overdue";

export default function HomePage() {
  const { loading, views, totals, txns } = useLedger();
  const { openAdd, openRepay } = useUI();
  const [filter, setFilter] = useState<F>("all");

  const counts = useMemo(() => ({
    overdue: views.filter((v) => v.overdue).length,
  }), [views]);

  const activity = useMemo(() => {
    const byDebt = new Map(views.map((v) => [v.id, v]));
    const pass = (v: (typeof views)[number]) =>
      filter === "all" || (filter === "owe" && v.direction === "owe") || (filter === "owed" && v.direction === "owed") ||
      (filter === "settled" && (v.status === "settled" || v.status === "written_off")) || (filter === "overdue" && v.overdue);
    return txns
      .map((t) => ({ txn: t, view: byDebt.get(t.debtId)! }))
      .filter((x) => x.view && pass(x.view))
      .sort((a, b) => compareTxnDesc(a.txn, b.txn))
      .slice(0, 8);
  }, [txns, views, filter]);

  const net = totals.net;
  const empty = !loading && views.length === 0;

  return (
    <div className="grid grid-cols-1 gap-5">
      <PageHeader
        subtitle={format(new Date(), "EEEE, d MMMM")}
        title="Overview"
        actions={<Button asChild variant="outline" size="icon" aria-label="Analytics"><Link href="/analytics"><ChartNoAxesCombined /></Link></Button>}
      />

      {loading ? (
        <div className="grid grid-cols-1 gap-3"><Skeleton className="h-44" /><div className="grid grid-cols-2 gap-3"><Skeleton className="h-20" /><Skeleton className="h-20" /></div></div>
      ) : (
        <section aria-label="Financial overview" className="grid grid-cols-1 gap-3">
          <Card className="gap-5 overflow-hidden py-6">
            <div className="px-6">
              <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                Net position {net > 0 ? <TrendingUp className="size-4 text-owed" /> : net < 0 ? <TrendingDown className="size-4 text-owe" /> : null}
              </p>
              <p data-testid="net-position" className={cn("tabular mt-1 text-[2.6rem] leading-none font-semibold tracking-tight", net > 0 && "text-owed", net < 0 && "text-owe")}>
                {net > 0 && "+"}{net < 0 && "−"}<Amount paise={Math.abs(net)} />
              </p>
              <p className="mt-2 text-xs text-muted-foreground">{net === 0 ? "You’re all square." : net > 0 ? "More is owed to you than you owe." : "You owe more than is owed to you."} Owed to Me − I Owe.</p>
            </div>
            <div className="grid grid-cols-2 divide-x border-t pt-5">
              <div className="px-6">
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><span className="size-2 rounded-full bg-owe" />Total I Owe</p>
                <Amount paise={totals.totalOwe} className="mt-1 block text-xl font-semibold" />
              </div>
              <div className="px-6">
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><span className="size-2 rounded-full bg-owed" />Total Owed to Me</p>
                <Amount paise={totals.totalOwed} className="mt-1 block text-xl font-semibold" />
              </div>
            </div>
          </Card>
          <div className="grid grid-cols-2 gap-3">
            <Card className="gap-1 py-4"><div className="px-4"><p className="text-xs text-muted-foreground">Total repaid</p><Amount paise={totals.repaid} className="text-lg font-semibold" /><p className="text-[11px] text-muted-foreground">by you</p></div></Card>
            <Card className="gap-1 py-4"><div className="px-4"><p className="text-xs text-muted-foreground">Total received</p><Amount paise={totals.received} className="text-lg font-semibold" /><p className="text-[11px] text-muted-foreground">paid back to you</p></div></Card>
          </div>
        </section>
      )}

      <section aria-label="Quick actions" className="grid grid-cols-2 gap-2.5">
        <QuickAction icon={ArrowUpRight} label="Add Debt" tone="owe" onClick={() => openAdd({ direction: "owe" })} />
        <QuickAction icon={ArrowDownLeft} label="Add Money Owed to Me" tone="owed" onClick={() => openAdd({ direction: "owed" })} />
        <QuickAction icon={Undo2} label="Record Repayment" onClick={() => openRepay({ direction: "owe" })} />
        <QuickAction icon={HandCoins} label="Record Money Received" onClick={() => openRepay({ direction: "owed" })} />
      </section>

      <BackupReminder />

      {empty ? (
        <Card className="items-center gap-3 border-dashed py-10 text-center">
          <Sparkles className="size-6 text-muted-foreground" />
          <div className="px-6"><p className="font-medium">Your ledger is empty</p><p className="mt-1 text-sm text-muted-foreground">Add your first record above. Everything stays on this device.</p></div>
          <Button variant="ghost" size="sm" onClick={async () => { await loadDemoData(); toast.success("Demo data loaded. Remove it any time from Settings."); }}>Try with demo data</Button>
        </Card>
      ) : loading ? null : (
        <section aria-label="Recent activity" className="grid grid-cols-1 gap-2">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Recent activity</h2>
            <Button asChild variant="link" size="sm" className="h-auto p-0"><Link href="/activity">See all</Link></Button>
          </div>
          <div className="-mx-4 overflow-x-auto px-4 no-scrollbar">
            <Tabs value={filter} onValueChange={(v) => setFilter(v as F)}>
              <TabsList className="w-max min-w-full" aria-label="Filter recent activity">
                <TabsTrigger value="all">All</TabsTrigger>
                <TabsTrigger value="owe">I Owe</TabsTrigger>
                <TabsTrigger value="owed">Owed to Me</TabsTrigger>
                <TabsTrigger value="settled">Settled</TabsTrigger>
                <TabsTrigger value="overdue">Overdue{counts.overdue > 0 && <span className="rounded-full bg-destructive px-1.5 text-[10px] text-white">{counts.overdue}</span>}</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          <Card className="gap-0 py-1">
            <div className="divide-y px-4">
              {activity.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">Nothing to show for this filter.</p>}
              {activity.map(({ txn, view }) => <ActivityItem key={txn.id} txn={txn} view={view} />)}
            </div>
          </Card>
        </section>
      )}
    </div>
  );
}

function QuickAction({ icon: Icon, label, tone, onClick }: { icon: typeof Undo2; label: string; tone?: "owe" | "owed"; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex flex-col items-start gap-3 rounded-xl border bg-card p-4 text-left shadow-xs transition active:scale-[0.97] hover:border-ring/40">
      <span className={cn("grid size-10 shrink-0 place-items-center rounded-full bg-secondary", tone === "owe" && "bg-owe-soft text-owe", tone === "owed" && "bg-owed-soft text-owed")}><Icon className="size-5" /></span>
      <span className="text-sm leading-snug font-semibold">{label}</span>
    </button>
  );
}
