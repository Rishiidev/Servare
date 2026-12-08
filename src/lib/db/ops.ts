import { db as defaultDb, type LedgerDB } from "./index";
import { formatINR } from "../money";
import { isValidISODate } from "../dates";
import { deriveStatus, summarize } from "../ledger";
import { uid } from "../utils";
import { summarizeSavings } from "../savings";
import type { AdjustEffect, Debt, Direction, Gullak, GullakColor, Person, SavingsTxn, Txn, TxnType } from "../types";

/** User-facing business-rule violation (shown verbatim in toasts/forms). */
export class LedgerError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LedgerError";
  }
}

const clean = (s: string | undefined | null) => {
  const t = (s ?? "").trim();
  return t.length ? t : undefined;
};

function assertAmount(amount: number) {
  if (!Number.isSafeInteger(amount) || amount <= 0) throw new LedgerError("Amount must be a positive value.");
}
function assertDate(date: string, label = "Date") {
  if (!isValidISODate(date)) throw new LedgerError(`${label} is not a valid date.`);
}

export interface CreateRecordInput {
  personId?: string;
  name: string;
  mobile?: string;
  direction: Direction;
  amount: number; // paise
  category: string;
  description: string;
  date: string;
  dueDate?: string;
  notes?: string;
}

/** All mutating operations. Each runs in ONE Dexie transaction so ledger + cached status never diverge. */
export function createOps(db: LedgerDB = defaultDb) {
  const T = [db.people, db.debts, db.transactions] as const;

  async function syncStatus(debtId: string) {
    const debt = await db.debts.get(debtId);
    if (!debt) return;
    const txns = await db.transactions.where("debtId").equals(debtId).toArray();
    const status = deriveStatus(summarize(txns));
    if (debt.status !== status) await db.debts.update(debtId, { status, updatedAt: Date.now() });
    else await db.debts.update(debtId, { updatedAt: Date.now() });
  }

  async function outstandingOf(debtId: string): Promise<{ debt: Debt; outstanding: number }> {
    const debt = await db.debts.get(debtId);
    if (!debt) throw new LedgerError("This record no longer exists.");
    const txns = await db.transactions.where("debtId").equals(debtId).toArray();
    return { debt, outstanding: summarize(txns).outstanding };
  }

  async function addTxn(debt: Debt, type: TxnType, amount: number, date: string, notes?: string, effect?: AdjustEffect) {
    const t: Txn = { id: uid(), debtId: debt.id, personId: debt.personId, type, amount, date, createdAt: Date.now() };
    if (clean(notes)) t.notes = clean(notes);
    if (effect) t.effect = effect;
    await db.transactions.add(t);
    return t;
  }

  async function nameTaken(name: string, exceptId?: string) {
    const n = name.trim().toLowerCase();
    const all = await db.people.toArray();
    return all.find((p) => p.id !== exceptId && p.name.trim().toLowerCase() === n);
  }

  return {
    async createPerson(input: { name: string; mobile?: string; notes?: string }): Promise<string> {
      const name = input.name.trim();
      if (!name) throw new LedgerError("Name is required.");
      return db.transaction("rw", db.people, async () => {
        if (await nameTaken(name)) throw new LedgerError(`${name} is already in your People list.`);
        const now = Date.now();
        const p: Person = { id: uid(), name, mobile: clean(input.mobile), notes: clean(input.notes), createdAt: now, updatedAt: now };
        await db.people.add(p);
        return p.id;
      });
    },

    async updatePerson(id: string, input: { name: string; mobile?: string; notes?: string }) {
      const name = input.name.trim();
      if (!name) throw new LedgerError("Name is required.");
      await db.transaction("rw", db.people, async () => {
        if (await nameTaken(name, id)) throw new LedgerError(`Another person is already called ${name}.`);
        await db.people.update(id, { name, mobile: clean(input.mobile), notes: clean(input.notes), updatedAt: Date.now() });
      });
    },

    /** Deleting a person removes all of their records and ledger entries. */
    async deletePerson(id: string) {
      await db.transaction("rw", ...T, async () => {
        await db.transactions.where("personId").equals(id).delete();
        await db.debts.where("personId").equals(id).delete();
        await db.people.delete(id);
      });
    },

    /** Creates the record AND its opening ledger entry. Same person (by id or exact name) is reused; records are never merged. */
    async createRecord(input: CreateRecordInput): Promise<string> {
      assertAmount(input.amount);
      assertDate(input.date);
      if (input.dueDate) {
        assertDate(input.dueDate, "Due date");
        if (input.dueDate < input.date) throw new LedgerError("Due date cannot be before the record date.");
      }
      const name = input.name.trim();
      if (!name && !input.personId) throw new LedgerError("Person's name is required.");
      if (!clean(input.category)) throw new LedgerError("Category is required.");
      return db.transaction("rw", ...T, async () => {
        const now = Date.now();
        let person = input.personId ? await db.people.get(input.personId) : await nameTaken(name);
        if (!person) {
          person = { id: uid(), name, mobile: clean(input.mobile), createdAt: now, updatedAt: now };
          await db.people.add(person);
        } else if (!person.mobile && clean(input.mobile)) {
          await db.people.update(person.id, { mobile: clean(input.mobile), updatedAt: now });
        }
        const debt: Debt = {
          id: uid(),
          personId: person.id,
          direction: input.direction,
          category: input.category.trim(),
          description: input.description.trim(),
          originalAmount: input.amount,
          dateCreated: input.date,
          dueDate: clean(input.dueDate),
          notes: clean(input.notes),
          status: "outstanding",
          createdAt: now,
          updatedAt: now,
        };
        await db.debts.add(debt);
        await addTxn(debt, input.direction === "owe" ? "borrowed" : "lent", input.amount, input.date, clean(input.description));
        return debt.id;
      });
    },

    /** Non-financial details only. Amount changes must go through an Adjustment so they stay auditable. */
    async updateRecord(debtId: string, patch: { category: string; description: string; dateCreated: string; dueDate?: string; notes?: string }) {
      assertDate(patch.dateCreated);
      if (patch.dueDate) {
        assertDate(patch.dueDate, "Due date");
        if (patch.dueDate < patch.dateCreated) throw new LedgerError("Due date cannot be before the record date.");
      }
      if (!clean(patch.category)) throw new LedgerError("Category is required.");
      await db.transaction("rw", ...T, async () => {
        const debt = await db.debts.get(debtId);
        if (!debt) throw new LedgerError("This record no longer exists.");
        await db.debts.update(debtId, {
          category: patch.category.trim(),
          description: patch.description.trim(),
          dateCreated: patch.dateCreated,
          dueDate: clean(patch.dueDate),
          notes: clean(patch.notes),
          updatedAt: Date.now(),
        });
        const opening = await db.transactions.where("debtId").equals(debtId).filter((t) => t.type === "borrowed" || t.type === "lent").first();
        if (opening && opening.date !== patch.dateCreated) await db.transactions.update(opening.id, { date: patch.dateCreated });
      });
    },

    /** Partial (or full) repayment. Cannot exceed the outstanding balance. */
    async addRepayment(debtId: string, amount: number, date: string, notes?: string) {
      assertAmount(amount);
      assertDate(date);
      await db.transaction("rw", ...T, async () => {
        const { debt, outstanding } = await outstandingOf(debtId);
        if (outstanding <= 0) throw new LedgerError("This record has nothing outstanding.");
        if (amount > outstanding)
          throw new LedgerError(`That is more than the ${formatINR(outstanding)} outstanding. Use “Adjust balance” first if the amount really changed.`);
        await addTxn(debt, debt.direction === "owe" ? "repayment_made" : "repayment_received", amount, date, notes);
        await syncStatus(debtId);
      });
    },

    /** Records a repayment of exactly the remaining balance. */
    async settleInFull(debtId: string, date: string, notes?: string) {
      assertDate(date);
      await db.transaction("rw", ...T, async () => {
        const { debt, outstanding } = await outstandingOf(debtId);
        if (outstanding <= 0) throw new LedgerError("This record is already closed.");
        await addTxn(debt, debt.direction === "owe" ? "repayment_made" : "repayment_received", outstanding, date, clean(notes) ?? "Settled in full");
        await syncStatus(debtId);
      });
    },

    /** Forgive / write off the remaining balance. Not a repayment: it never counts towards totals repaid/received. */
    async writeOff(debtId: string, date: string, notes?: string) {
      assertDate(date);
      await db.transaction("rw", ...T, async () => {
        const { debt, outstanding } = await outstandingOf(debtId);
        if (outstanding <= 0) throw new LedgerError("This record is already closed.");
        await addTxn(debt, "write_off", outstanding, date, clean(notes) ?? "Forgiven / written off");
        await syncStatus(debtId);
      });
    },

    /** Explicit adjustment workflow: the ONLY way to change the amount after creation. */
    async adjust(debtId: string, amount: number, effect: AdjustEffect, date: string, notes?: string) {
      assertAmount(amount);
      assertDate(date);
      if (!clean(notes)) throw new LedgerError("Please add a note explaining the adjustment.");
      await db.transaction("rw", ...T, async () => {
        const { debt, outstanding } = await outstandingOf(debtId);
        if (effect === "decrease" && amount > outstanding)
          throw new LedgerError(`A decrease cannot exceed the ${formatINR(outstanding)} outstanding.`);
        await addTxn(debt, "adjustment", amount, date, notes, effect);
        await syncStatus(debtId);
      });
    },

    async deleteRecord(debtId: string) {
      await db.transaction("rw", ...T, async () => {
        await db.transactions.where("debtId").equals(debtId).delete();
        await db.debts.delete(debtId);
      });
    },


    /* ---------------- Savings (Gullak) ---------------- */
    async createGullak(input: { name: string; emoji: string; color: GullakColor; target?: number; targetDate?: string; notes?: string; opening?: number; date?: string }): Promise<string> {
      const name = input.name.trim();
      if (!name) throw new LedgerError("Give your gullak a name.");
      if (input.target !== undefined) assertAmount(input.target);
      if (input.targetDate) assertDate(input.targetDate, "Target date");
      if (input.opening !== undefined) { assertAmount(input.opening); assertDate(input.date ?? ""); }
      return db.transaction("rw", db.gullaks, db.savingsTxns, async () => {
        const all = await db.gullaks.toArray();
        if (all.some((g) => g.name.trim().toLowerCase() === name.toLowerCase())) throw new LedgerError(`You already have a gullak called “${name}”.`);
        const now = Date.now();
        const g: Gullak = { id: uid(), name, emoji: input.emoji || "🐷", color: input.color, target: input.target, targetDate: clean(input.targetDate), notes: clean(input.notes), createdAt: now, updatedAt: now };
        await db.gullaks.add(g);
        if (input.opening) await db.savingsTxns.add({ id: uid(), gullakId: g.id, type: "deposit", amount: input.opening, date: input.date!, notes: "Opening balance", createdAt: now });
        return g.id;
      });
    },

    async updateGullak(id: string, input: { name: string; emoji: string; color: GullakColor; target?: number; targetDate?: string; notes?: string }) {
      const name = input.name.trim();
      if (!name) throw new LedgerError("Give your gullak a name.");
      if (input.target !== undefined) assertAmount(input.target);
      if (input.targetDate) assertDate(input.targetDate, "Target date");
      await db.transaction("rw", db.gullaks, async () => {
        const all = await db.gullaks.toArray();
        if (all.some((g) => g.id !== id && g.name.trim().toLowerCase() === name.toLowerCase())) throw new LedgerError(`You already have a gullak called “${name}”.`);
        await db.gullaks.update(id, { name, emoji: input.emoji || "🐷", color: input.color, target: input.target, targetDate: clean(input.targetDate), notes: clean(input.notes), updatedAt: Date.now() });
      });
    },

    async deposit(gullakId: string, amount: number, date: string, notes?: string): Promise<SavingsTxn> {
      assertAmount(amount);
      assertDate(date);
      return db.transaction("rw", db.gullaks, db.savingsTxns, async () => {
        if (!(await db.gullaks.get(gullakId))) throw new LedgerError("This gullak no longer exists.");
        const t: SavingsTxn = { id: uid(), gullakId, type: "deposit", amount, date, createdAt: Date.now() };
        if (clean(notes)) t.notes = clean(notes);
        await db.savingsTxns.add(t);
        await db.gullaks.update(gullakId, { updatedAt: t.createdAt });
        return t;
      });
    },

    /** Withdrawals can never exceed the current balance. */
    async withdraw(gullakId: string, amount: number, date: string, notes?: string): Promise<SavingsTxn> {
      assertAmount(amount);
      assertDate(date);
      return db.transaction("rw", db.gullaks, db.savingsTxns, async () => {
        if (!(await db.gullaks.get(gullakId))) throw new LedgerError("This gullak no longer exists.");
        const { balance } = summarizeSavings(await db.savingsTxns.where("gullakId").equals(gullakId).toArray());
        if (amount > balance) throw new LedgerError(`You only have ${formatINR(balance)} in this gullak.`);
        const t: SavingsTxn = { id: uid(), gullakId, type: "withdrawal", amount, date, createdAt: Date.now() };
        if (clean(notes)) t.notes = clean(notes);
        await db.savingsTxns.add(t);
        await db.gullaks.update(gullakId, { updatedAt: t.createdAt });
        return t;
      });
    },

    /** Only used by the "Undo" on a just-made quick deposit. */
    async undoSavingsTxn(id: string) {
      await db.savingsTxns.delete(id);
    },

    async deleteGullak(id: string) {
      await db.transaction("rw", db.gullaks, db.savingsTxns, async () => {
        await db.savingsTxns.where("gullakId").equals(id).delete();
        await db.gullaks.delete(id);
      });
    },

    async getSetting<V = unknown>(key: string): Promise<V | undefined> {
      return (await db.settings.get(key))?.value as V | undefined;
    },
    async setSetting(key: string, value: unknown) {
      await db.settings.put({ key, value });
    },

    async addCustomCategory(name: string) {
      const n = name.trim();
      if (!n) throw new LedgerError("Category name is required.");
      await db.transaction("rw", db.settings, async () => {
        const cur = ((await db.settings.get("customCategories"))?.value as string[] | undefined) ?? [];
        if (!cur.some((c) => c.toLowerCase() === n.toLowerCase())) await db.settings.put({ key: "customCategories", value: [...cur, n] });
      });
    },
  };
}

export const ops = createOps();
