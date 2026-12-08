import { z } from "zod";
import { db as defaultDb, type LedgerDB } from "./index";
import { deriveStatus, summarize, txnDelta } from "../ledger";
import { isValidISODate } from "../dates";
import { SETTING_KEYS } from "../constants";
import { GULLAK_COLORS, type Debt, type Gullak, type Person, type SavingsTxn, type Txn } from "../types";

export const BACKUP_FORMAT = "debt-gratitude-ledger-backup";
export const BACKUP_VERSION = 1;

const date = z.string().refine(isValidISODate, "invalid date");
const paise = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);
const ts = z.number().int().nonnegative();

const personSchema = z.object({
  id: z.string().min(1), name: z.string().trim().min(1),
  mobile: z.string().optional(), notes: z.string().optional(), createdAt: ts, updatedAt: ts,
});
const debtSchema = z.object({
  id: z.string().min(1), personId: z.string().min(1), direction: z.enum(["owe", "owed"]),
  category: z.string().trim().min(1), description: z.string(), originalAmount: paise,
  dateCreated: date, dueDate: date.optional(), notes: z.string().optional(),
  status: z.enum(["outstanding", "partial", "settled", "written_off"]), createdAt: ts, updatedAt: ts,
});
const txnSchema = z.object({
  id: z.string().min(1), debtId: z.string().min(1), personId: z.string().min(1),
  type: z.enum(["borrowed", "lent", "repayment_made", "repayment_received", "adjustment", "write_off"]),
  amount: paise, effect: z.enum(["increase", "decrease"]).optional(), date, notes: z.string().optional(), createdAt: ts,
});

const gullakSchema = z.object({
  id: z.string().min(1), name: z.string().trim().min(1), emoji: z.string(), color: z.enum(GULLAK_COLORS),
  target: paise.optional(), targetDate: date.optional(), notes: z.string().optional(), createdAt: ts, updatedAt: ts,
});
const savingsTxnSchema = z.object({
  id: z.string().min(1), gullakId: z.string().min(1), type: z.enum(["deposit", "withdrawal"]),
  amount: paise, date, notes: z.string().optional(), createdAt: ts,
});

const backupSchema = z.object({
  app: z.literal(BACKUP_FORMAT),
  version: z.literal(BACKUP_VERSION),
  exportedAt: z.string(),
  counts: z.object({ people: z.number(), debts: z.number(), transactions: z.number(), gullaks: z.number().default(0), savingsTransactions: z.number().default(0) }),
  data: z.object({
    people: z.array(personSchema),
    debts: z.array(debtSchema),
    transactions: z.array(txnSchema),
    gullaks: z.array(gullakSchema).default([]),
    savingsTransactions: z.array(savingsTxnSchema).default([]),
    settings: z.object({ customCategories: z.array(z.string()).optional(), backupReminderDays: z.number().optional() }).default({}),
  }),
});

export type BackupFile = z.infer<typeof backupSchema>;

export interface BackupSummary { people: number; debts: number; transactions: number; gullaks: number; savingsTransactions: number; exportedAt: string }
export type ParseResult = { ok: true; file: BackupFile; summary: BackupSummary } | { ok: false; errors: string[] };

export async function exportBackup(db: LedgerDB = defaultDb): Promise<BackupFile> {
  const [people, debts, transactions, gullaks, savingsTransactions, customCategories, backupReminderDays] = await Promise.all([
    db.people.toArray(), db.debts.toArray(), db.transactions.toArray(), db.gullaks.toArray(), db.savingsTxns.toArray(),
    db.settings.get(SETTING_KEYS.customCategories), db.settings.get(SETTING_KEYS.backupReminderDays),
  ]);
  return {
    app: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: new Date().toISOString(),
    counts: { people: people.length, debts: debts.length, transactions: transactions.length, gullaks: gullaks.length, savingsTransactions: savingsTransactions.length },
    data: {
      people, debts, transactions, gullaks, savingsTransactions,
      settings: {
        customCategories: customCategories?.value as string[] | undefined,
        backupReminderDays: backupReminderDays?.value as number | undefined,
      },
    },
  } as BackupFile;
}

/** Validates structure AND financial integrity (relations, ledger rules, no negative balances). Never writes anything. */
export function parseBackup(text: string): ParseResult {
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { return { ok: false, errors: ["This file is not valid JSON."] }; }
  const parsed = backupSchema.safeParse(raw);
  if (!parsed.success) {
    const errs = parsed.error.issues.slice(0, 6).map((i) => `${i.path.join(".") || "file"}: ${i.message}`);
    return { ok: false, errors: ["This is not a valid ledger backup.", ...errs] };
  }
  const f = parsed.data;
  const errors: string[] = [];
  const { people, debts, transactions } = f.data;
  const { gullaks, savingsTransactions } = f.data;
  if (f.counts.people !== people.length || f.counts.debts !== debts.length || f.counts.transactions !== transactions.length || f.counts.gullaks !== gullaks.length || f.counts.savingsTransactions !== savingsTransactions.length)
    errors.push("Record counts in the file header do not match its contents (file may be truncated or edited).");

  const dupes = (ids: string[]) => ids.length !== new Set(ids).size;
  if (dupes(people.map((p) => p.id)) || dupes(debts.map((d) => d.id)) || dupes(transactions.map((t) => t.id)) || dupes(gullaks.map((g) => g.id)) || dupes(savingsTransactions.map((t) => t.id))) errors.push("The file contains duplicate IDs.");

  const peopleIds = new Set(people.map((p) => p.id));
  const debtById = new Map(debts.map((d) => [d.id, d]));
  for (const d of debts) if (!peopleIds.has(d.personId)) { errors.push(`A record points to a person that is not in the file (${d.id}).`); break; }
  const byDebt = new Map<string, Txn[]>();
  for (const t of transactions as Txn[]) {
    const d = debtById.get(t.debtId);
    if (!d) { errors.push(`A ledger entry points to a missing record (${t.id}).`); break; }
    if (d.personId !== t.personId) { errors.push(`A ledger entry's person does not match its record (${t.id}).`); break; }
    const okType =
      t.type === "adjustment" || t.type === "write_off" ||
      (d.direction === "owe" ? t.type === "borrowed" || t.type === "repayment_made" : t.type === "lent" || t.type === "repayment_received");
    if (!okType) { errors.push(`A ledger entry type contradicts its record's direction (${t.id}).`); break; }
    if (t.type === "adjustment" && !t.effect) { errors.push(`An adjustment has no increase/decrease effect (${t.id}).`); break; }
    (byDebt.get(t.debtId) ?? byDebt.set(t.debtId, []).get(t.debtId)!).push(t);
  }
  if (!errors.length) {
    for (const d of debts) {
      const list = (byDebt.get(d.id) ?? []).sort((a, b) => (a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1));
      const s = summarize(list);
      if (s.opening !== d.originalAmount) { errors.push(`Ledger does not add up to the original amount for a record (${d.id}).`); break; }
      let run = 0;
      for (const t of list) { run += txnDelta(t); if (run < 0) { errors.push(`A record's ledger goes below zero (${d.id}).`); break; } }
      if (errors.length) break;
    }
  }
  if (!errors.length) {
    const gIds = new Set(gullaks.map((g) => g.id));
    const bySav = new Map<string, SavingsTxn[]>();
    for (const t of savingsTransactions as SavingsTxn[]) {
      if (!gIds.has(t.gullakId)) { errors.push(`A savings entry points to a missing gullak (${t.id}).`); break; }
      (bySav.get(t.gullakId) ?? bySav.set(t.gullakId, []).get(t.gullakId)!).push(t);
    }
    if (!errors.length) {
      for (const [gid, list] of bySav) {
        list.sort((a, b) => (a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1));
        let run = 0;
        for (const t of list) { run += t.type === "deposit" ? t.amount : -t.amount; if (run < 0) { errors.push(`A gullak's savings go below zero (${gid}).`); break; } }
        if (errors.length) break;
      }
    }
  }
  if (errors.length) return { ok: false, errors };
  return { ok: true, file: f, summary: { ...f.counts, exportedAt: f.exportedAt } };
}

/** Replaces ALL local data with the backup, atomically (all-or-nothing). Status is recomputed from the ledger, not trusted. */
export async function restoreBackup(file: BackupFile, db: LedgerDB = defaultDb) {
  const people = file.data.people as Person[];
  const txns = file.data.transactions as Txn[];
  const byDebt = new Map<string, Txn[]>();
  for (const t of txns) (byDebt.get(t.debtId) ?? byDebt.set(t.debtId, []).get(t.debtId)!).push(t);
  const debts = (file.data.debts as Debt[]).map((d) => ({ ...d, status: deriveStatus(summarize(byDebt.get(d.id) ?? [])) }));

  await db.transaction("rw", [db.people, db.debts, db.transactions, db.settings, db.gullaks, db.savingsTxns], async () => {
    await Promise.all([db.people.clear(), db.debts.clear(), db.transactions.clear(), db.gullaks.clear(), db.savingsTxns.clear()]);
    await db.gullaks.bulkAdd(file.data.gullaks as Gullak[]);
    await db.savingsTxns.bulkAdd(file.data.savingsTransactions as SavingsTxn[]);
    await db.people.bulkAdd(people);
    await db.debts.bulkAdd(debts);
    await db.transactions.bulkAdd(txns);
    const s = file.data.settings;
    if (s.customCategories) await db.settings.put({ key: SETTING_KEYS.customCategories, value: s.customCategories });
    if (s.backupReminderDays !== undefined) await db.settings.put({ key: SETTING_KEYS.backupReminderDays, value: s.backupReminderDays });
  });
}

/** Wipes every table (used by "Erase all data" and tests). */
export async function clearAllData(db: LedgerDB = defaultDb) {
  await db.transaction("rw", [db.people, db.debts, db.transactions, db.settings, db.gullaks, db.savingsTxns], async () => {
    await Promise.all([db.people.clear(), db.debts.clear(), db.transactions.clear(), db.settings.clear(), db.gullaks.clear(), db.savingsTxns.clear()]);
  });
}
