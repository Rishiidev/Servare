import { addMonths, endOfMonth, format, startOfMonth, subMonths } from "date-fns";
import { txnDelta } from "./ledger";
import type { DebtView, Direction, SavingsTxn } from "./types";

export interface MonthPoint {
  key: string; // yyyy-MM
  label: string; // Dec 26
  borrowed: number; lent: number; repaid: number; received: number; writtenOff: number;
  oweOutstanding: number; owedOutstanding: number;
}

/** Build month buckets (default last 12) from the ledger. Outstanding trend = running balance at each month end. */
export function monthlySeries(views: DebtView[], months = 12, now = new Date()): MonthPoint[] {
  const start = startOfMonth(subMonths(now, months - 1));
  const startKey = format(start, "yyyy-MM-dd");
  const points: MonthPoint[] = [];
  for (let i = 0; i < months; i++) {
    const m = addMonths(start, i);
    points.push({ key: format(m, "yyyy-MM"), label: format(m, "MMM yy"), borrowed: 0, lent: 0, repaid: 0, received: 0, writtenOff: 0, oweOutstanding: 0, owedOutstanding: 0 });
  }
  const idx = new Map(points.map((p, i) => [p.key, i]));
  const opening: Record<Direction, number> = { owe: 0, owed: 0 };
  for (const v of views) {
    for (const t of v.txns) {
      const delta = txnDelta(t);
      if (t.date < startKey) { opening[v.direction] += delta; continue; }
      const i = idx.get(t.date.slice(0, 7));
      if (i === undefined) continue; // future-dated beyond window
      const p = points[i];
      if (t.type === "borrowed") p.borrowed += t.amount;
      else if (t.type === "lent") p.lent += t.amount;
      else if (t.type === "repayment_made") p.repaid += t.amount;
      else if (t.type === "repayment_received") p.received += t.amount;
      else if (t.type === "write_off") p.writtenOff += t.amount;
      if (v.direction === "owe") p.oweOutstanding += delta; else p.owedOutstanding += delta;
    }
  }
  let o = opening.owe, w = opening.owed;
  for (const p of points) { o += p.oweOutstanding; w += p.owedOutstanding; p.oweOutstanding = o; p.owedOutstanding = w; }
  return points;
}

export function categoryBreakdown(views: DebtView[], direction: Direction) {
  const m = new Map<string, number>();
  for (const v of views) if (v.direction === direction && v.outstanding > 0) m.set(v.category, (m.get(v.category) ?? 0) + v.outstanding);
  return [...m.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
}

/** Top people by outstanding balance in one direction (creditors = I owe them, debtors = they owe me). */
export function topPeople(views: DebtView[], direction: Direction, limit = 5) {
  const m = new Map<string, { id: string; name: string; value: number }>();
  for (const v of views) {
    if (v.direction !== direction || v.outstanding <= 0) continue;
    const cur = m.get(v.personId) ?? { id: v.personId, name: v.person?.name ?? "Unknown", value: 0 };
    cur.value += v.outstanding;
    m.set(v.personId, cur);
  }
  return [...m.values()].sort((a, b) => b.value - a.value).slice(0, limit);
}

export { endOfMonth };

export interface SavingsPoint { key: string; label: string; deposited: number; withdrawn: number; balance: number }

/** Monthly savings flow and running total balance (all gullaks), rebuilt from the savings ledger. */
export function savingsSeries(txns: SavingsTxn[], months = 12, now = new Date()): SavingsPoint[] {
  const start = startOfMonth(subMonths(now, months - 1));
  const startKey = format(start, "yyyy-MM-dd");
  const pts: SavingsPoint[] = Array.from({ length: months }, (_, i) => { const m = addMonths(start, i); return { key: format(m, "yyyy-MM"), label: format(m, "MMM yy"), deposited: 0, withdrawn: 0, balance: 0 }; });
  const idx = new Map(pts.map((p, i) => [p.key, i]));
  let opening = 0;
  for (const t of txns) {
    const delta = t.type === "deposit" ? t.amount : -t.amount;
    if (t.date < startKey) { opening += delta; continue; }
    const i = idx.get(t.date.slice(0, 7));
    if (i === undefined) continue;
    if (t.type === "deposit") pts[i].deposited += t.amount; else pts[i].withdrawn += t.amount;
  }
  let run = opening;
  for (const p of pts) { run += p.deposited - p.withdrawn; p.balance = run; }
  return pts;
}
