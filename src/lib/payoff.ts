import { addDays, addMonths, parseISO, format } from "date-fns";
import type { DebtView } from "./types";

export interface DebtFree {
  borrowed: number;
  repaid: number;
  outstanding: number;
  pct: number; // 0..1 of everything you've borrowed that you have repaid
  monthlyPace: number; // paise/month, from the last 90 days of repayments
  months: number | null;
  date: string | null; // yyyy-MM-dd
}

/** How far along am I, and (at the recent pace) when will I be debt-free? Only "I Owe" records count. */
export function projectDebtFree(views: DebtView[], today: string): DebtFree | null {
  const owe = views.filter((v) => v.direction === "owe");
  if (!owe.length) return null;
  const borrowed = owe.reduce((a, v) => a + v.opening + v.increases, 0);
  const repaid = owe.reduce((a, v) => a + v.repaid, 0);
  const outstanding = owe.reduce((a, v) => a + v.outstanding, 0);
  const since = format(addDays(parseISO(today), -90), "yyyy-MM-dd");
  const recent = owe.flatMap((v) => v.txns).filter((t) => t.type === "repayment_made" && t.date >= since && t.date <= today).reduce((a, t) => a + t.amount, 0);
  const monthlyPace = Math.round(recent / 3);
  let months: number | null = null, date: string | null = null;
  if (outstanding > 0 && monthlyPace > 0) {
    months = Math.max(1, Math.ceil(outstanding / monthlyPace));
    if (months <= 120) date = format(addMonths(parseISO(today), months), "yyyy-MM-dd"); else months = null;
  }
  return { borrowed, repaid, outstanding, pct: borrowed > 0 ? Math.min(1, repaid / borrowed) : 0, monthlyPace, months, date };
}
