/** All money is stored as integer paise (1 INR = 100 paise). Never floats. */
export type Direction = "owe" | "owed"; // owe = I Owe, owed = Owed to Me
export type TxnType = "borrowed" | "lent" | "repayment_made" | "repayment_received" | "adjustment" | "write_off";
export type DebtStatus = "outstanding" | "partial" | "settled" | "written_off";
export type AdjustEffect = "increase" | "decrease";

export interface Person {
  id: string;
  name: string;
  mobile?: string;
  notes?: string;
  createdAt: number;
  updatedAt: number;
}

export interface Debt {
  id: string;
  personId: string;
  direction: Direction;
  category: string;
  description: string;
  originalAmount: number; // paise
  dateCreated: string; // yyyy-MM-dd
  dueDate?: string; // yyyy-MM-dd
  notes?: string;
  /** Cached; always re-derived from the ledger inside the same DB transaction as any change. */
  status: DebtStatus;
  createdAt: number;
  updatedAt: number;
}

export interface Txn {
  id: string;
  debtId: string;
  personId: string;
  type: TxnType;
  amount: number; // paise, always > 0
  effect?: AdjustEffect; // only for type === "adjustment"
  date: string; // yyyy-MM-dd effective date
  notes?: string;
  createdAt: number; // timestamp (ms)
}

export interface Setting {
  key: string;
  value: unknown;
}

export interface LedgerSummary {
  opening: number;
  increases: number;
  decreases: number;
  repaid: number;
  writtenOff: number;
  outstanding: number;
}

export interface DebtView extends Debt, LedgerSummary {
  person?: Person;
  overdue: boolean;
  lastActivity: number;
  txns: Txn[];
}

export const DIRECTION_LABEL: Record<Direction, string> = { owe: "I Owe", owed: "Owed to Me" };

export const TXN_LABEL: Record<TxnType, string> = {
  borrowed: "Borrowed",
  lent: "Money Lent",
  repayment_made: "Repayment Made",
  repayment_received: "Repayment Received",
  adjustment: "Adjustment",
  write_off: "Write Off",
};

export const STATUS_LABEL: Record<DebtStatus, string> = {
  outstanding: "Outstanding",
  partial: "Partly repaid",
  settled: "Settled",
  written_off: "Written off",
};

/* ---------- Savings (Gullak) ---------- */
export type SavingsTxnType = "deposit" | "withdrawal";
export const GULLAK_COLORS = ["lime", "sky", "amber", "rose", "violet", "teal"] as const;
export type GullakColor = (typeof GULLAK_COLORS)[number];

/** A "gullak" is a savings pot, optionally with a target amount and date. */
export interface Gullak {
  id: string;
  name: string;
  emoji: string;
  color: GullakColor;
  target?: number; // paise
  targetDate?: string; // yyyy-MM-dd
  notes?: string;
  createdAt: number;
  updatedAt: number;
}

export interface SavingsTxn {
  id: string;
  gullakId: string;
  type: SavingsTxnType;
  amount: number; // paise, > 0
  date: string; // yyyy-MM-dd
  notes?: string;
  createdAt: number;
}

export interface GullakView extends Gullak {
  deposited: number;
  withdrawn: number;
  balance: number;
  progress: number; // 0..1 (0 when there is no target)
  reached: boolean;
  txns: SavingsTxn[]; // oldest first
  lastActivity: number;
}

export type AppMode = "both" | "debt" | "savings";
