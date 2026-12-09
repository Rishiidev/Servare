"use client";
import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader } from "@/components/layout/page-header";
import { Amount } from "@/components/common/amount";
import { useLedger } from "@/hooks/use-ledger";
import { useUI } from "@/hooks/use-ui";
import { categoryBreakdown, monthlySeries, savingsSeries, topPeople } from "@/lib/analytics";
import { showsDebt, showsSavings, useAppMode } from "@/lib/mode";
import { GULLAK_HUES } from "@/lib/gullak-style";
import { formatCompact, formatINR } from "@/lib/money";
import { formatDate } from "@/lib/dates";
import { compareTxnDesc } from "@/lib/ledger";

const OWE = "var(--owe)";
const OWED = "var(--owed)";
const axis = { fontSize: 11, fill: "var(--muted-foreground)" };

const noopSubscribe = () => () => {};
/** false during prerender, true in the browser (charts need real layout widths). */
function useMounted() {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

function ChartTip({ active, payload, label }: { active?: boolean; payload?: { name?: string; value?: number; color?: string }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-md">
      <p className="mb-1 font-medium">{label}</p>
      {payload.map((p) => (
        <p key={p.name} className="flex items-center gap-1.5 text-muted-foreground"><span className="size-2 rounded-full" style={{ background: p.color }} />{p.name}: <span className="tabular font-medium text-foreground">{formatINR(p.value ?? 0)}</span></p>
      ))}
    </div>
  );
}

function Legend({ items }: { items: { label: string; color: string }[] }) {
  return <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">{items.map((i) => <span key={i.label} className="flex items-center gap-1.5"><span className="size-2 rounded-full" style={{ background: i.color }} />{i.label}</span>)}</div>;
}

export default function AnalyticsPage() {
  const { loading, views, txns, gullaks, savingsTxns } = useLedger();
  const mode = useAppMode();
  const debt = showsDebt(mode), sav = showsSavings(mode);
  const { openPerson, openRecord } = useUI();
  const mounted = useMounted();
  const [months, setMonths] = useState("12");
  const series = useMemo(() => monthlySeries(views, Number(months)), [views, months]);
  const sSeries = useMemo(() => savingsSeries(savingsTxns, Number(months)), [savingsTxns, months]);
  const owe = useMemo(() => categoryBreakdown(views, "owe"), [views]);
  const owed = useMemo(() => categoryBreakdown(views, "owed"), [views]);
  const creditors = useMemo(() => topPeople(views, "owe"), [views]);
  const debtors = useMemo(() => topPeople(views, "owed"), [views]);
  const lastRepaid = useMemo(() => txns.filter((t) => t.type === "repayment_made").sort(compareTxnDesc).slice(0, 5), [txns]);
  const lastReceived = useMemo(() => txns.filter((t) => t.type === "repayment_received").sort(compareTxnDesc).slice(0, 5), [txns]);
  const nameOf = (id: string) => views.find((v) => v.personId === id)?.person?.name ?? "Unknown";
  const total = (k: "repaid" | "received") => series.reduce((a, p) => a + p[k], 0);

  if (loading || !mounted) return <div className="grid grid-cols-1 gap-4"><PageHeader title="Analytics" /><Skeleton className="h-64" /><Skeleton className="h-64" /></div>;
  if ((debt ? txns.length : 0) + (sav ? savingsTxns.length : 0) === 0) return (
    <div className="grid grid-cols-1 gap-4"><PageHeader title="Analytics" actions={<BackBtn />} />
      <div className="rounded-xl border border-dashed py-14 text-center text-sm text-muted-foreground">Charts appear once you add a few records.</div></div>
  );

  const common = { margin: { top: 8, right: 8, bottom: 0, left: -8 } };
  const xProps = { dataKey: "label", tick: axis, tickLine: false, axisLine: false, interval: "preserveStartEnd" as const, minTickGap: 18 };
  const yProps = { tick: axis, tickLine: false, axisLine: false, tickFormatter: (v: number) => formatCompact(v), width: 52 };

  return (
    <div className="grid grid-cols-1 gap-4">
      <PageHeader title="Analytics" subtitle="Last months at a glance" actions={<BackBtn />} search={false} />
      <Tabs value={months} onValueChange={setMonths}><TabsList aria-label="Range"><TabsTrigger value="6">6 months</TabsTrigger><TabsTrigger value="12">12 months</TabsTrigger></TabsList></Tabs>

      {sav && (
        <>
          <Card>
            <CardHeader><CardTitle>Savings over time</CardTitle><CardDescription>Total across all gullaks at each month end</CardDescription></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={sSeries} {...common}>
                  <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
                  <XAxis {...xProps} /><YAxis {...yProps} /><Tooltip content={<ChartTip />} cursor={{ stroke: "var(--border)" }} />
                  <Line type="monotone" dataKey="balance" name="Saved" stroke="var(--primary)" strokeWidth={2.5} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Deposits &amp; withdrawals</CardTitle><CardDescription>What you stashed and took out each month</CardDescription></CardHeader>
            <CardContent className="grid gap-3">
              <Legend items={[{ label: "Deposited", color: "var(--primary)" }, { label: "Withdrawn", color: OWE }]} />
              <ResponsiveContainer width="100%" height={190}>
                <BarChart data={sSeries} {...common}>
                  <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
                  <XAxis {...xProps} /><YAxis {...yProps} /><Tooltip content={<ChartTip />} cursor={{ fill: "var(--accent)" }} />
                  <Bar dataKey="deposited" name="Deposited" fill="var(--primary)" radius={[4, 4, 0, 0]} maxBarSize={18} />
                  <Bar dataKey="withdrawn" name="Withdrawn" fill={OWE} radius={[4, 4, 0, 0]} maxBarSize={18} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Where your savings sit</CardTitle></CardHeader>
            <CardContent className="grid gap-3.5">
              {gullaks.filter((g) => g.balance > 0).length === 0 && <p className="py-3 text-sm text-muted-foreground">Nothing saved yet.</p>}
              {[...gullaks].sort((a, b) => b.balance - a.balance).filter((g) => g.balance > 0).map((g) => (
                <div key={g.id} className="grid gap-1.5">
                  <span className="flex items-baseline justify-between text-sm"><span className="font-medium">{g.emoji} {g.name}</span><Amount paise={g.balance} className="font-semibold" /></span>
                  <Progress value={(g.balance / Math.max(...gullaks.map((x) => x.balance), 1)) * 100} className="h-1.5" style={{ ["--p" as string]: GULLAK_HUES[g.color] }} />
                </div>
              ))}
            </CardContent>
          </Card>
        </>
      )}
      {debt && (
        <>
      <Card>
        <CardHeader><CardTitle>Outstanding trend</CardTitle><CardDescription>Balance at each month end, rebuilt from the ledger</CardDescription></CardHeader>
        <CardContent className="grid grid-cols-1 gap-3">
          <Legend items={[{ label: "I Owe", color: OWE }, { label: "Owed to Me", color: OWED }]} />
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={series} {...common}>
              <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
              <XAxis {...xProps} /><YAxis {...yProps} /><Tooltip content={<ChartTip />} cursor={{ stroke: "var(--border)" }} />
              <Line type="monotone" dataKey="oweOutstanding" name="I Owe" stroke={OWE} strokeWidth={2.25} dot={false} />
              <Line type="monotone" dataKey="owedOutstanding" name="Owed to Me" stroke={OWED} strokeWidth={2.25} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Monthly borrowing &amp; lending</CardTitle><CardDescription>New money you borrowed vs lent each month</CardDescription></CardHeader>
        <CardContent className="grid grid-cols-1 gap-3">
          <Legend items={[{ label: "Borrowed", color: OWE }, { label: "Lent", color: OWED }]} />
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={series} {...common}>
              <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
              <XAxis {...xProps} /><YAxis {...yProps} /><Tooltip content={<ChartTip />} cursor={{ fill: "var(--accent)" }} />
              <Bar dataKey="borrowed" name="Borrowed" fill={OWE} radius={[4, 4, 0, 0]} maxBarSize={18} />
              <Bar dataKey="lent" name="Lent" fill={OWED} radius={[4, 4, 0, 0]} maxBarSize={18} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Repayments &amp; money received</CardTitle><CardDescription>Actual payments only; write-offs are excluded</CardDescription></CardHeader>
        <CardContent>
          <Tabs defaultValue="repaid">
            <TabsList><TabsTrigger value="repaid">Repayments made</TabsTrigger><TabsTrigger value="received">Money received</TabsTrigger></TabsList>
            {([["repaid", "repaid", "Repaid", OWE, lastRepaid], ["received", "received", "Received", OWED, lastReceived]] as const).map(([val, key, name, color, last]) => (
              <TabsContent key={val} value={val} className="grid grid-cols-1 gap-3">
                <p className="text-sm text-muted-foreground">{name} in this period: <Amount paise={total(key)} className="font-semibold text-foreground" /></p>
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={series} {...common}>
                    <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
                    <XAxis {...xProps} /><YAxis {...yProps} /><Tooltip content={<ChartTip />} cursor={{ fill: "var(--accent)" }} />
                    <Bar dataKey={key} name={name} fill={color} radius={[4, 4, 0, 0]} maxBarSize={22} />
                  </BarChart>
                </ResponsiveContainer>
                <div>
                  <p className="mb-1 text-xs font-medium text-muted-foreground">Latest {val === "repaid" ? "repayments" : "receipts"}</p>
                  {last.length === 0 && <p className="py-2 text-sm text-muted-foreground">None yet.</p>}
                  <ul className="divide-y">
                    {last.map((t) => (
                      <li key={t.id}><button className="flex w-full items-center justify-between py-2 text-left text-sm" onClick={() => openRecord(t.debtId)}>
                        <span><span className="font-medium">{nameOf(t.personId)}</span><span className="block text-xs text-muted-foreground">{formatDate(t.date)}</span></span>
                        <Amount paise={t.amount} className="font-semibold" />
                      </button></li>
                    ))}
                  </ul>
                </div>
              </TabsContent>
            ))}
          </Tabs>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Outstanding by category</CardTitle></CardHeader>
        <CardContent>
          <Tabs defaultValue="owe">
            <TabsList><TabsTrigger value="owe">I Owe</TabsTrigger><TabsTrigger value="owed">Owed to Me</TabsTrigger></TabsList>
            {([["owe", owe, OWE], ["owed", owed, OWED]] as const).map(([val, data, color]) => (
              <TabsContent key={val} value={val}>
                {data.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">Nothing outstanding.</p> : (
                  <ResponsiveContainer width="100%" height={Math.max(120, data.length * 38 + 16)}>
                    <BarChart data={data} layout="vertical" margin={{ top: 4, right: 12, bottom: 0, left: 0 }}>
                      <XAxis type="number" hide />
                      <YAxis type="category" dataKey="name" tick={axis} tickLine={false} axisLine={false} width={96} />
                      <Tooltip content={<ChartTip />} cursor={{ fill: "var(--accent)" }} />
                      <Bar dataKey="value" name="Outstanding" fill={color} radius={[0, 4, 4, 0]} barSize={16} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </TabsContent>
            ))}
          </Tabs>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Ranking title="Top creditors" subtitle="People you owe the most" rows={creditors} color="bg-owe" empty="You don’t owe anyone right now." onOpen={openPerson} />
        <Ranking title="Top debtors" subtitle="People who owe you the most" rows={debtors} color="bg-owed" empty="Nobody owes you right now." onOpen={openPerson} />
      </div>
        </>
      )}
    </div>
  );
}

function BackBtn() {
  return <Button asChild variant="outline" size="icon" aria-label="Back to overview"><Link prefetch={false} href="/"><ArrowLeft /></Link></Button>;
}

function Ranking({ title, subtitle, rows, color, empty, onOpen }: { title: string; subtitle: string; rows: { id: string; name: string; value: number }[]; color: string; empty: string; onOpen: (id: string) => void }) {
  const max = rows[0]?.value ?? 1;
  return (
    <Card>
      <CardHeader><CardTitle>{title}</CardTitle><CardDescription>{subtitle}</CardDescription></CardHeader>
      <CardContent className="grid grid-cols-1 gap-3.5">
        {rows.length === 0 && <p className="py-3 text-sm text-muted-foreground">{empty}</p>}
        {rows.map((r, i) => (
          <button key={r.id} onClick={() => onOpen(r.id)} className="grid grid-cols-1 gap-1.5 text-left">
            <span className="flex items-baseline justify-between text-sm"><span className="font-medium"><span className="mr-2 text-xs text-muted-foreground">{i + 1}</span>{r.name}</span><Amount paise={r.value} className="font-semibold" /></span>
            <Progress value={(r.value / max) * 100} className="h-1.5" indicatorClassName={color} />
          </button>
        ))}
      </CardContent>
    </Card>
  );
}
