import { formatINR } from "./money";
import type { DebtStatus, DebtView, Direction, Person, Txn } from "./types";

export type SortKey = "newest" | "oldest" | "highest" | "lowest";
export type StatusFilter = "all" | "active" | "settled" | "overdue" | DebtStatus;

export interface RecordFilters {
  query: string;
  direction: Direction | "all";
  category: string; // "all" or a category
  status: StatusFilter;
  from?: string; // yyyy-MM-dd
  to?: string;
  sort: SortKey;
}

export const DEFAULT_FILTERS: RecordFilters = { query: "", direction: "all", category: "all", status: "all", sort: "newest" };

export function activeFilterCount(f: RecordFilters): number {
  return [f.direction !== "all", f.category !== "all", f.status !== "all", !!f.from, !!f.to, f.sort !== "newest"].filter(Boolean).length;
}

const digits = (s: string) => s.replace(/\D/g, "");

/** Search by person name, mobile number, amount (₹) or description/category/notes. */
export function matchesQuery(v: DebtView, q: string): boolean {
  const query = q.trim().toLowerCase();
  if (!query) return true;
  const hay = [v.person?.name, v.description, v.category, v.notes].filter(Boolean).join(" ").toLowerCase();
  if (hay.includes(query)) return true;
  const qd = digits(query);
  if (qd && v.person?.mobile && digits(v.person.mobile).includes(qd)) return true;
  const numeric = query.replace(/[₹,\s]/g, "");
  if (/^\d+(\.\d+)?$/.test(numeric)) {
    const amounts = [v.originalAmount, v.outstanding];
    return amounts.some((a) => a / 100 === Number(numeric) || String(a / 100).startsWith(numeric) || formatINR(a).replace(/[₹,]/g, "").startsWith(numeric));
  }
  return false;
}

export function matchesStatus(v: DebtView, s: StatusFilter): boolean {
  switch (s) {
    case "all": return true;
    case "active": return v.status === "outstanding" || v.status === "partial";
    case "settled": return v.status === "settled" || v.status === "written_off";
    case "overdue": return v.overdue;
    default: return v.status === s;
  }
}

export function filterRecords(views: DebtView[], f: RecordFilters): DebtView[] {
  const out = views.filter(
    (v) =>
      (f.direction === "all" || v.direction === f.direction) &&
      (f.category === "all" || v.category === f.category) &&
      matchesStatus(v, f.status) &&
      (!f.from || v.dateCreated >= f.from) &&
      (!f.to || v.dateCreated <= f.to) &&
      matchesQuery(v, f.query),
  );
  const amount = (v: DebtView) => v.opening + v.increases; // gross amount of the record
  out.sort((a, b) => {
    switch (f.sort) {
      case "oldest": return a.dateCreated === b.dateCreated ? a.createdAt - b.createdAt : a.dateCreated < b.dateCreated ? -1 : 1;
      case "highest": return amount(b) - amount(a);
      case "lowest": return amount(a) - amount(b);
      default: return a.dateCreated === b.dateCreated ? b.createdAt - a.createdAt : a.dateCreated < b.dateCreated ? 1 : -1;
    }
  });
  return out;
}

export function matchesPerson(p: Person, q: string): boolean {
  const query = q.trim().toLowerCase();
  if (!query) return true;
  if (p.name.toLowerCase().includes(query)) return true;
  const qd = digits(query);
  return !!qd && !!p.mobile && digits(p.mobile).includes(qd);
}

export type ActivityEntry = { txn: Txn; view: DebtView };
