import { addDays, format, parseISO, subDays } from "date-fns";
import type { Gullak, GullakView, SavingsTxn } from "./types";

/** Savings balance is always derived from the savings ledger (deposits − withdrawals). */
export function summarizeSavings(txns: readonly SavingsTxn[]) {
  let deposited = 0, withdrawn = 0;
  for (const t of txns) (t.type === "deposit" ? (deposited += t.amount) : (withdrawn += t.amount));
  return { deposited, withdrawn, balance: deposited - withdrawn };
}

const cmp = (a: SavingsTxn, b: SavingsTxn) => (a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1);

export function buildGullakViews(gullaks: Gullak[], txns: SavingsTxn[]): GullakView[] {
  const by = new Map<string, SavingsTxn[]>();
  for (const t of txns) (by.get(t.gullakId) ?? by.set(t.gullakId, []).get(t.gullakId)!).push(t);
  return gullaks
    .map((g) => {
      const list = (by.get(g.id) ?? []).sort(cmp);
      const s = summarizeSavings(list);
      const progress = g.target ? Math.max(0, Math.min(1, s.balance / g.target)) : 0;
      return { ...g, ...s, progress, reached: !!g.target && s.balance >= g.target, txns: list, lastActivity: list.length ? list[list.length - 1].createdAt : g.createdAt };
    })
    .sort((a, b) => b.lastActivity - a.lastActivity);
}

export function savingsTotals(views: GullakView[]) {
  return views.reduce((a, v) => ({ saved: a.saved + v.balance, deposited: a.deposited + v.deposited, withdrawn: a.withdrawn + v.withdrawn }), { saved: 0, deposited: 0, withdrawn: 0 });
}

export interface Streak {
  current: number; // consecutive days with a deposit, ending today (or yesterday: today is still open)
  best: number;
  depositedToday: boolean;
  last7: { date: string; label: string; hit: boolean }[];
}

/** Daily saving streak across every gullak. A streak survives until the end of the day after your last deposit. */
export function computeStreak(txns: readonly SavingsTxn[], today: string): Streak {
  const days = new Set(txns.filter((t) => t.type === "deposit").map((t) => t.date));
  const t0 = parseISO(today);
  const iso = (d: Date) => format(d, "yyyy-MM-dd");
  const depositedToday = days.has(today);
  let cursor = depositedToday ? t0 : subDays(t0, 1);
  let current = 0;
  while (days.has(iso(cursor))) { current++; cursor = subDays(cursor, 1); }
  // best run ever
  const sorted = [...days].sort();
  let best = 0, run = 0, prev: Date | null = null;
  for (const d of sorted) {
    const dt = parseISO(d);
    run = prev && iso(addDays(prev, 1)) === d ? run + 1 : 1;
    best = Math.max(best, run);
    prev = dt;
  }
  const last7 = Array.from({ length: 7 }, (_, i) => { const d = subDays(t0, 6 - i); return { date: iso(d), label: format(d, "EEEEE"), hit: days.has(iso(d)) }; });
  return { current, best, depositedToday, last7 };
}

export const MILESTONES = [25, 50, 75, 100] as const;
/** Highest milestone (%) the progress has reached, or 0. */
export function milestoneOf(progress: number): number {
  return [...MILESTONES].reverse().find((m) => progress * 100 >= m) ?? 0;
}
