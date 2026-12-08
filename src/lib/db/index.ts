import Dexie, { type EntityTable } from "dexie";
import type { Debt, Person, Setting, Txn } from "../types";

export class LedgerDB extends Dexie {
  people!: EntityTable<Person, "id">;
  debts!: EntityTable<Debt, "id">;
  transactions!: EntityTable<Txn, "id">;
  settings!: EntityTable<Setting, "key">;

  constructor(name = "debt-gratitude-ledger") {
    super(name);
    this.version(1).stores({
      people: "id, name, mobile, updatedAt",
      debts: "id, personId, direction, category, status, dateCreated, dueDate, [personId+direction]",
      transactions: "id, debtId, personId, type, date, createdAt, [debtId+date]",
      settings: "key",
    });
  }
}

/** Single shared instance. IndexedDB is only touched when a query runs, so SSR/prerender is safe. */
export const db = new LedgerDB();
