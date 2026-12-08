"use client";
import { createContext, useContext, useMemo, type ReactNode } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { buildViews, computeTotals, type Totals } from "@/lib/ledger";
import { todayISO } from "@/lib/dates";
import { DEFAULT_CATEGORIES, SETTING_KEYS } from "@/lib/constants";
import { buildGullakViews, computeStreak, savingsTotals, type Streak } from "@/lib/savings";
import type { DebtView, GullakView, Person, SavingsTxn, Txn } from "@/lib/types";

interface LedgerState {
  loading: boolean;
  people: Person[];
  views: DebtView[];
  txns: Txn[];
  gullaks: GullakView[];
  savingsTxns: SavingsTxn[];
  savings: { saved: number; deposited: number; withdrawn: number };
  streak: Streak;
  totals: Totals;
  categories: string[];
  customCategories: string[];
  lastBackupAt?: number;
  backupReminderDays: number;
  today: string;
}

const empty: Totals = { totalOwe: 0, totalOwed: 0, net: 0, repaid: 0, received: 0 };
const emptyStreak: Streak = { current: 0, best: 0, depositedToday: false, last7: [] };
const Ctx = createContext<LedgerState | null>(null);

/** One live query over every table: any write anywhere re-renders all consumers immediately. */
export function LedgerProvider({ children }: { children: ReactNode }) {
  const raw = useLiveQuery(async () => {
    const [people, debts, txns, settings, gullaks, savingsTxns] = await Promise.all([db.people.toArray(), db.debts.toArray(), db.transactions.toArray(), db.settings.toArray(), db.gullaks.toArray(), db.savingsTxns.toArray()]);
    return { people, debts, txns, settings, gullaks, savingsTxns };
  }, []);

  const state = useMemo<LedgerState>(() => {
    if (!raw) return { loading: true, people: [], views: [], txns: [], gullaks: [], savingsTxns: [], savings: { saved: 0, deposited: 0, withdrawn: 0 }, streak: emptyStreak, totals: empty, categories: [...DEFAULT_CATEGORIES], customCategories: [], backupReminderDays: 7, today: todayISO() };
    const today = todayISO();
    const s = new Map(raw.settings.map((x) => [x.key, x.value]));
    const custom = (s.get(SETTING_KEYS.customCategories) as string[] | undefined) ?? [];
    const views = buildViews(raw.people, raw.debts, raw.txns, today);
    // categories already used on records but missing from the list (e.g. restored data) are still selectable
    const used = [...new Set(raw.debts.map((d) => d.category))];
    const categories = [...new Set([...DEFAULT_CATEGORIES, ...custom, ...used])];
    const gullaks = buildGullakViews(raw.gullaks, raw.savingsTxns);
    return {
      loading: false,
      gullaks,
      savingsTxns: raw.savingsTxns,
      savings: savingsTotals(gullaks),
      streak: computeStreak(raw.savingsTxns, today),
      people: raw.people,
      views,
      txns: raw.txns,
      totals: computeTotals(views),
      categories,
      customCategories: custom,
      lastBackupAt: s.get(SETTING_KEYS.lastBackupAt) as number | undefined,
      backupReminderDays: (s.get(SETTING_KEYS.backupReminderDays) as number | undefined) ?? 7,
      today,
    };
  }, [raw]);

  return <Ctx.Provider value={state}>{children}</Ctx.Provider>;
}

export function useLedger(): LedgerState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useLedger must be used inside <LedgerProvider>");
  return v;
}
