import type { Debt, DebtStatus, DebtView, Direction, LedgerSummary, Person, Txn } from "./types";

/** Signed effect of a ledger entry on the outstanding balance of its debt. */
export function txnDelta(t: Pick<Txn, "type" | "amount" | "effect">): number {
  switch (t.type) {
    case "borrowed":
    case "lent":
      return t.amount;
    case "repayment_made":
    case "repayment_received":
    case "write_off":
      return -t.amount;
    case "adjustment":
      return t.effect === "decrease" ? -t.amount : t.amount;
  }
}

/** The outstanding balance is ALWAYS computed from ledger entries; it is never stored or edited. */
export function summarize(txns: readonly Txn[]): LedgerSummary {
  const s: LedgerSummary = { opening: 0, increases: 0, decreases: 0, repaid: 0, writtenOff: 0, outstanding: 0 };
  for (const t of txns) {
    switch (t.type) {
      case "borrowed":
      case "lent":
        s.opening += t.amount;
        break;
      case "repayment_made":
      case "repayment_received":
        s.repaid += t.amount;
        break;
      case "write_off":
        s.writtenOff += t.amount;
        break;
      case "adjustment":
        if (t.effect === "decrease") s.decreases += t.amount;
        else s.increases += t.amount;
        break;
    }
    s.outstanding += txnDelta(t);
  }
  return s;
}

export function deriveStatus(s: LedgerSummary): DebtStatus {
  if (s.outstanding > 0) return s.repaid > 0 ? "partial" : "outstanding";
  return s.writtenOff > 0 ? "written_off" : "settled";
}

export function isActive(status: DebtStatus): boolean {
  return status === "outstanding" || status === "partial";
}

export function isOverdue(debt: Pick<Debt, "dueDate">, outstanding: number, today: string): boolean {
  return outstanding > 0 && !!debt.dueDate && debt.dueDate < today;
}

export function buildViews(people: Person[], debts: Debt[], txns: Txn[], today: string): DebtView[] {
  const peopleById = new Map(people.map((p) => [p.id, p]));
  const byDebt = new Map<string, Txn[]>();
  for (const t of txns) {
    const arr = byDebt.get(t.debtId);
    if (arr) arr.push(t);
    else byDebt.set(t.debtId, [t]);
  }
  return debts.map((d) => {
    const list = (byDebt.get(d.id) ?? []).sort(compareTxnAsc);
    const s = summarize(list);
    return {
      ...d,
      ...s,
      // status is derived from the ledger on every read; the stored value is only a cache
      status: deriveStatus(s),
      person: peopleById.get(d.personId),
      overdue: isOverdue(d, s.outstanding, today),
      lastActivity: list.length ? list[list.length - 1].createdAt : d.createdAt,
      txns: list,
    };
  });
}

export function compareTxnAsc(a: Txn, b: Txn): number {
  return a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1;
}
export function compareTxnDesc(a: Txn, b: Txn): number {
  return compareTxnAsc(b, a);
}

export interface Totals {
  totalOwe: number;
  totalOwed: number;
  net: number;
  repaid: number; // repayments I made
  received: number; // repayments I received
}

export function computeTotals(views: DebtView[]): Totals {
  const t: Totals = { totalOwe: 0, totalOwed: 0, net: 0, repaid: 0, received: 0 };
  for (const v of views) {
    if (v.direction === "owe") {
      t.totalOwe += v.outstanding;
      t.repaid += v.repaid;
    } else {
      t.totalOwed += v.outstanding;
      t.received += v.repaid;
    }
  }
  t.net = t.totalOwed - t.totalOwe; // Net = Owed to Me − I Owe (no per-person netting)
  return t;
}

export interface PersonStats {
  oweOutstanding: number;
  owedOutstanding: number;
  oweOriginal: number;
  owedOriginal: number;
  repaid: number;
  received: number;
  records: number;
}

export function personStats(views: DebtView[]): PersonStats {
  const s: PersonStats = { oweOutstanding: 0, owedOutstanding: 0, oweOriginal: 0, owedOriginal: 0, repaid: 0, received: 0, records: views.length };
  for (const v of views) {
    if (v.direction === "owe") {
      s.oweOutstanding += v.outstanding;
      s.oweOriginal += v.opening + v.increases;
      s.repaid += v.repaid;
    } else {
      s.owedOutstanding += v.outstanding;
      s.owedOriginal += v.opening + v.increases;
      s.received += v.repaid;
    }
  }
  return s;
}

export function opensDirection(type: Txn["type"]): Direction | null {
  return type === "borrowed" ? "owe" : type === "lent" ? "owed" : null;
}
