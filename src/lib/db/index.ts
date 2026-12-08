import Dexie, { type EntityTable } from "dexie";
import { IS_DEMO } from "../demo-mode";
import type { Debt, Gullak, Person, SavingsTxn, Setting, Txn } from "../types";

export class LedgerDB extends Dexie {
  people!: EntityTable<Person, "id">;
  debts!: EntityTable<Debt, "id">;
  transactions!: EntityTable<Txn, "id">;
  settings!: EntityTable<Setting, "key">;
  gullaks!: EntityTable<Gullak, "id">;
  savingsTxns!: EntityTable<SavingsTxn, "id">;

  constructor(name = IS_DEMO ? "servare-demo" : "debt-gratitude-ledger") {
    super(name);
    this.version(1).stores({
      people: "id, name, mobile, updatedAt",
      debts: "id, personId, direction, category, status, dateCreated, dueDate, [personId+direction]",
      transactions: "id, debtId, personId, type, date, createdAt, [debtId+date]",
      settings: "key",
    });
    // v2: savings (Gullak). Existing debt tables are untouched.
    this.version(2).stores({
      people: "id, name, mobile, updatedAt",
      debts: "id, personId, direction, category, status, dateCreated, dueDate, [personId+direction]",
      transactions: "id, debtId, personId, type, date, createdAt, [debtId+date]",
      settings: "key",
      gullaks: "id, name, createdAt",
      savingsTxns: "id, gullakId, type, date, createdAt, [gullakId+date]",
    });
  }
}

/** Single shared instance. IndexedDB is only touched when a query runs, so SSR/prerender is safe. */
export const db = new LedgerDB();
