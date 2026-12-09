"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDownLeft, ArrowDownToLine, ArrowUpRight, ChartNoAxesCombined, Flame, HandCoins, PiggyBank, Plus, Sparkles, TrendingDown, TrendingUp, Undo2 } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Amount } from "@/components/common/amount";
import { CountUp } from "@/components/common/count-up";
import { LogoTile } from "@/components/common/logo";
import { BackupReminder } from "@/components/home/backup-reminder";
import { ActivityItem } from "@/components/activity-item";
import { SavingsOverview } from "@/components/savings/savings-overview";
import { TodayCard } from "@/components/home/today-card";
import { InstallCard } from "@/components/home/install-card";
import { projectDebtFree } from "@/lib/payoff";
import { Progress } from "@/components/ui/progress";
import { SavingsActivity } from "@/components/savings/savings-activity";
import { useLedger } from "@/hooks/use-ledger";
import { useUI } from "@/hooks/use-ui";
import { compareTxnDesc } from "@/lib/ledger";
import { loadDemoData } from "@/lib/db/demo";
import { showsDebt, showsSavings, useAppMode } from "@/lib/mode";
import { APP_NAME } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { Search } from "lucide-react";

type F = "all" | "owe" | "owed" | "settled" | "overdue";

export default function HomePage() {
  const mode = useAppMode();
  const { loading, views, gullaks } = useLedger();
  const { setSearchOpen } = useUI();
  const debt = showsDebt(mode), sav = showsSavings(mode);
  const empty = !loading && (debt ? views.length === 0 : true) && (sav ? gullaks.length === 0 : true);

  return (
    <div className="grid grid-cols-1 gap-5">
      <header className="flex items-center justify-between gap-3 pt-6 pb-1 md:pt-10">
        <div className="flex min-w-0 items-center gap-3">
          <LogoTile className="size-11 rounded-[14px] md:hidden" />
          <div className="min-w-0"><p className="text-sm text-muted-foreground">{format(new Date(), "EEEE, d MMMM")}</p><h1 className="truncate text-[1.75rem] leading-tight font-semibold tracking-tight">{mode === "savings" ? "Savings" : "Overview"}</h1></div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <Button variant="outline" size="icon" aria-label="Search" onClick={() => setSearchOpen(true)}><Search /></Button>
          <Button asChild variant="outline" size="icon" aria-label="Analytics"><Link prefetch={false} href="/analytics"><ChartNoAxesCombined /></Link></Button>
        </div>
      </header>
      <h2 className="sr-only">{APP_NAME}</h2>

      {empty ? (
        <>
          <QuickActions debt={debt} sav={sav} />
          <Welcome mode={mode} />
        </>
      ) : (
        <>
          <TodayCard />
          {debt && <DebtHero />}
          {sav && (debt ? <SavingsGlance /> : <SavingsOverview />)}
          <QuickActions debt={debt} sav={sav} />
          <InstallCard />
          <BackupReminder />
          {debt && <DebtActivity />}
          {sav && !debt && <SavingsActivity />}
        </>
      )}
    </div>
  );
}

function Welcome({ mode }: { mode: ReturnType<typeof useAppMode> }) {
  const { openAdd, openGullakForm } = useUI();
  return (
    <Card className="items-center gap-3 border-dashed py-10 text-center">
      <Sparkles className="size-6 text-muted-foreground" />
      <div className="px-6"><p className="font-medium">{mode === "savings" ? "Your savings start here" : mode === "debt" ? "Your ledger is empty" : "Nothing here yet"}</p><p className="mt-1 text-sm text-muted-foreground">Add your first {mode === "savings" ? "gullak" : mode === "debt" ? "record" : "gullak or record"}. Everything stays on this device.</p></div>
      <div className="flex flex-wrap justify-center gap-2 px-6">
        {mode !== "debt" && <Button onClick={() => openGullakForm()}><PiggyBank />New gullak</Button>}
        {mode !== "savings" && <Button variant={mode === "debt" ? "default" : "outline"} onClick={() => openAdd()}><Plus />Add record</Button>}
      </div>
      <Button variant="ghost" size="sm" onClick={async () => { await loadDemoData(); toast.success("Demo data loaded. Remove it any time from Settings."); }}>Try with demo data</Button>
    </Card>
  );
}

function DebtHero() {
  const { loading, totals, views, today } = useLedger();
  const path = projectDebtFree(views, today);
  if (loading) return <div className="grid gap-3"><Skeleton className="h-44" /><div className="grid grid-cols-2 gap-3"><Skeleton className="h-20" /><Skeleton className="h-20" /></div></div>;
  const net = totals.net;
  return (
    <section aria-label="Financial overview" className="grid grid-cols-1 gap-3">
      <Card className="gap-5 overflow-hidden py-6">
        <div className="px-6">
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">Net position {net > 0 ? <TrendingUp className="size-4 text-owed" /> : net < 0 ? <TrendingDown className="size-4 text-owe" /> : null}</p>
          <p data-testid="net-position" className={cn("tabular mt-1 text-[2.6rem] leading-none font-semibold tracking-tight", net > 0 && "text-owed", net < 0 && "text-owe")}>
            {net > 0 && "+"}{net < 0 && "−"}<CountUp paise={Math.abs(net)} />
          </p>
          <p className="mt-2 text-xs text-muted-foreground">{net === 0 ? "You’re all square." : net > 0 ? "More is owed to you than you owe." : "You owe more than is owed to you."} Owed to Me − I Owe.</p>
        </div>
        <div className="grid grid-cols-2 divide-x border-t pt-5">
          <div className="px-6"><p className="flex items-center gap-1.5 text-xs text-muted-foreground"><span className="size-2 rounded-full bg-owe" />Total I Owe</p><CountUp paise={totals.totalOwe} className="mt-1 block text-xl font-semibold" /></div>
          <div className="px-6"><p className="flex items-center gap-1.5 text-xs text-muted-foreground"><span className="size-2 rounded-full bg-owed" />Total Owed to Me</p><CountUp paise={totals.totalOwed} className="mt-1 block text-xl font-semibold" /></div>
        </div>
      </Card>
      {path && path.borrowed > 0 && path.outstanding > 0 && (
        <Card className="gap-2.5 py-4"><div className="px-5">
          <div className="flex items-baseline justify-between"><p className="text-sm font-semibold">Path to zero</p><p className="tabular text-sm text-muted-foreground" data-testid="repaid-pct">{Math.round(path.pct * 100)}% repaid</p></div>
          <Progress value={path.pct * 100} className="mt-2.5 h-2" indicatorClassName="bg-owed" aria-label="Share of borrowed money repaid" />
          <p className="mt-2.5 text-xs text-muted-foreground">{path.date ? <>At your recent pace of <Amount paise={Math.max(1000, Math.round(path.monthlyPace / 1000) * 1000)} />/month you’ll be debt-free around <b className="text-foreground">{format(new Date(path.date), "MMM yyyy")}</b>.</> : "Make a repayment and Stashh will estimate your debt-free date."}</p>
        </div></Card>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Card className="gap-1 py-4"><div className="px-4"><p className="text-xs text-muted-foreground">Total repaid</p><Amount paise={totals.repaid} className="text-lg font-semibold" /><p className="text-[11px] text-muted-foreground">by you</p></div></Card>
        <Card className="gap-1 py-4"><div className="px-4"><p className="text-xs text-muted-foreground">Total received</p><Amount paise={totals.received} className="text-lg font-semibold" /><p className="text-[11px] text-muted-foreground">paid back to you</p></div></Card>
      </div>
    </section>
  );
}

/** Compact savings card for the "both" mode. */
function SavingsGlance() {
  const { savings, streak, gullaks, loading } = useLedger();
  const { openStash, openGullakForm } = useUI();
  if (loading) return null;
  return (
    <Card className="gap-3 py-5">
      <div className="flex items-start justify-between gap-3 px-5">
        <Link prefetch={false} href="/savings" className="min-w-0">
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground"><PiggyBank className="size-4" />Total saved</p>
          <CountUp paise={savings.saved} className="mt-1 block text-3xl leading-none font-semibold tracking-tight" />
          <p data-testid="saved-total" className="sr-only">{savings.saved}</p>
        </Link>
        {streak.current > 0 && <span className="flex items-center gap-1 rounded-full bg-amber-400/15 px-2.5 py-1 text-sm font-semibold text-amber-600 dark:text-amber-400"><Flame className={cn("size-4", streak.depositedToday && "animate-flame fill-amber-400")} />{streak.current}</span>}
      </div>
      <div className="flex gap-2 px-5">
        <Button size="sm" onClick={() => (gullaks.length ? openStash() : openGullakForm())}>{gullaks.length ? "Add to gullak" : "Create gullak"}</Button>
        <Button asChild size="sm" variant="outline"><Link prefetch={false} href="/savings">{gullaks.length} gullak{gullaks.length === 1 ? "" : "s"}</Link></Button>
      </div>
    </Card>
  );
}

function QuickActions({ debt, sav }: { debt: boolean; sav: boolean }) {
  const { openAdd, openRepay, openStash, openGullakForm } = useUI();
  return (
    <section aria-label="Quick actions" className="grid grid-cols-2 gap-2.5">
      {sav && <QuickAction icon={PiggyBank} label="Add to Gullak" tone="brand" onClick={() => openStash()} />}
      {sav && <QuickAction icon={Plus} label="New Gullak" onClick={() => openGullakForm()} />}
      {debt && <QuickAction icon={ArrowUpRight} label="Add Debt" tone="owe" onClick={() => openAdd({ direction: "owe" })} />}
      {debt && <QuickAction icon={ArrowDownLeft} label="Add Money Owed to Me" tone="owed" onClick={() => openAdd({ direction: "owed" })} />}
      {debt && <QuickAction icon={Undo2} label="Record Repayment" onClick={() => openRepay({ direction: "owe" })} />}
      {debt && <QuickAction icon={HandCoins} label="Record Money Received" onClick={() => openRepay({ direction: "owed" })} />}
      {sav && !debt && <QuickAction icon={ArrowDownToLine} label="Withdraw" onClick={() => openStash({ type: "withdrawal" })} />}
    </section>
  );
}

function DebtActivity() {
  const { views, txns, loading } = useLedger();
  const [filter, setFilter] = useState<F>("all");
  const overdue = useMemo(() => views.filter((v) => v.overdue).length, [views]);
  const activity = useMemo(() => {
    const byDebt = new Map(views.map((v) => [v.id, v]));
    const pass = (v: (typeof views)[number]) =>
      filter === "all" || (filter === "owe" && v.direction === "owe") || (filter === "owed" && v.direction === "owed") ||
      (filter === "settled" && (v.status === "settled" || v.status === "written_off")) || (filter === "overdue" && v.overdue);
    return txns.map((t) => ({ txn: t, view: byDebt.get(t.debtId)! })).filter((x) => x.view && pass(x.view)).sort((a, b) => compareTxnDesc(a.txn, b.txn)).slice(0, 8);
  }, [txns, views, filter]);
  if (loading || views.length === 0) return null;
  return (
    <section aria-label="Recent activity" className="grid grid-cols-1 gap-2">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold">Recent activity</h2>
        <Button asChild variant="link" size="sm" className="h-auto p-0"><Link prefetch={false} href="/activity">See all</Link></Button>
      </div>
      <div className="-mx-4 overflow-x-auto px-4 no-scrollbar">
        <Tabs value={filter} onValueChange={(v) => setFilter(v as F)}>
          <TabsList className="w-max min-w-full" aria-label="Filter recent activity">
            <TabsTrigger value="all">All</TabsTrigger><TabsTrigger value="owe">I Owe</TabsTrigger><TabsTrigger value="owed">Owed to Me</TabsTrigger><TabsTrigger value="settled">Settled</TabsTrigger>
            <TabsTrigger value="overdue">Overdue{overdue > 0 && <span className="rounded-full bg-destructive-solid px-1.5 text-[10px] text-white">{overdue}</span>}</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
      <Card className="gap-0 py-1"><div className="divide-y px-4">
        {activity.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">Nothing to show for this filter.</p>}
        {activity.map(({ txn, view }) => <ActivityItem key={txn.id} txn={txn} view={view} />)}
      </div></Card>
    </section>
  );
}

function QuickAction({ icon: Icon, label, tone, onClick }: { icon: typeof Undo2; label: string; tone?: "owe" | "owed" | "brand"; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex flex-col items-start gap-3 rounded-xl border bg-card p-4 text-left shadow-xs transition active:scale-[0.97] hover:border-ring/40">
      <span className={cn("grid size-10 shrink-0 place-items-center rounded-full bg-secondary", tone === "owe" && "bg-owe-soft text-owe", tone === "owed" && "bg-owed-soft text-owed", tone === "brand" && "bg-brand text-brand-ink")}><Icon className="size-5" /></span>
      <span className="text-sm leading-snug font-semibold">{label}</span>
    </button>
  );
}
