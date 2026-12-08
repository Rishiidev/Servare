import { addDays, format, subDays } from "date-fns";
import { db as defaultDb, type LedgerDB } from "./index";
import { deriveStatus, summarize } from "../ledger";
import type { Debt, Direction, Person, Txn } from "../types";

const DEMO = "demo-";
const iso = (d: Date) => format(d, "yyyy-MM-dd");
const R = (n: number) => Math.round(n * 100);

/** Optional sample data. Every demo row has an id starting with "demo-" so it can be removed cleanly. */
export async function loadDemoData(db: LedgerDB = defaultDb) {
  const now = Date.now();
  const today = new Date();
  const people: Person[] = [
    ["rahul", "Rahul Sharma", "9876543210"], ["amit", "Amit Verma", "9123456780"], ["priya", "Priya Nair", "9988776655"], ["meera", "Meera Iyer", undefined],
  ].map(([k, name, mobile], i) => ({ id: `${DEMO}p-${k}`, name: name as string, mobile: mobile as string | undefined, createdAt: now + i, updatedAt: now + i }));

  type D = { key: string; p: string; dir: Direction; cat: string; desc: string; amt: number; ago: number; due?: number; events: { kind: "repay" | "writeoff" | "adjust-up"; amt?: number; ago: number; note?: string }[] };
  const defs: D[] = [
    { key: "1", p: "rahul", dir: "owe", cat: "Gratitude", desc: "Helped me during a difficult time", amt: 500, ago: 3, due: 27, events: [] },
    { key: "2", p: "amit", dir: "owed", cat: "Personal Help", desc: "Money I lent during a difficult time", amt: 200, ago: 12, due: -5, events: [] },
    { key: "3", p: "rahul", dir: "owed", cat: "Friends", desc: "Cab and dinner split", amt: 1500, ago: 40, events: [{ kind: "repay", amt: 500, ago: 20, note: "UPI" }] },
    { key: "4", p: "priya", dir: "owe", cat: "Emergency Help", desc: "Hospital deposit", amt: 10000, ago: 75, due: 10, events: [{ kind: "repay", amt: 3000, ago: 50 }, { kind: "repay", amt: 2000, ago: 14 }] },
    { key: "5", p: "meera", dir: "owe", cat: "Family", desc: "Festival gift money", amt: 800, ago: 95, events: [{ kind: "repay", amt: 800, ago: 60, note: "Settled" }] },
    { key: "6", p: "amit", dir: "owed", cat: "Business", desc: "Stock purchase advance", amt: 2500, ago: 130, events: [{ kind: "writeoff", ago: 30, note: "Forgiven" }] },
    { key: "7", p: "priya", dir: "owed", cat: "Gratitude", desc: "Small thank-you gift advance", amt: 600, ago: 8, events: [] },
  ];

  const debts: Debt[] = [];
  const txns: Txn[] = [];
  let seq = 0;
  const mk = (d: Debt, type: Txn["type"], amount: number, ago: number, notes?: string, effect?: Txn["effect"]) => {
    txns.push({ id: `${DEMO}t-${d.id}-${seq}`, debtId: d.id, personId: d.personId, type, amount, effect, date: iso(subDays(today, ago)), notes, createdAt: now - ago * 86_400_000 + seq++ });
  };
  for (const x of defs) {
    const d: Debt = {
      id: `${DEMO}d-${x.key}`, personId: `${DEMO}p-${x.p}`, direction: x.dir, category: x.cat, description: x.desc, originalAmount: R(x.amt),
      dateCreated: iso(subDays(today, x.ago)), dueDate: x.due === undefined ? undefined : iso(x.due >= 0 ? addDays(today, x.due) : subDays(today, -x.due)),
      status: "outstanding", createdAt: now - x.ago * 86_400_000, updatedAt: now,
    };
    mk(d, x.dir === "owe" ? "borrowed" : "lent", d.originalAmount, x.ago, x.desc);
    const list: Txn[] = [];
    for (const e of x.events) {
      if (e.kind === "repay") mk(d, x.dir === "owe" ? "repayment_made" : "repayment_received", R(e.amt!), e.ago, e.note);
      if (e.kind === "writeoff") {
        const out = summarize(txns.filter((t) => t.debtId === d.id)).outstanding;
        mk(d, "write_off", out, e.ago, e.note);
      }
    }
    void list;
    d.status = deriveStatus(summarize(txns.filter((t) => t.debtId === d.id)));
    debts.push(d);
  }
  const clean = txns.map((t) => (t.effect ? t : (({ effect, ...rest }) => (void effect, rest))(t)) as Txn);
  await db.transaction("rw", db.people, db.debts, db.transactions, async () => {
    await db.people.bulkPut(people);
    await db.debts.bulkPut(debts);
    await db.transactions.bulkPut(clean);
  });
}

export async function removeDemoData(db: LedgerDB = defaultDb) {
  await db.transaction("rw", db.people, db.debts, db.transactions, async () => {
    const startsDemo = (id: string) => id.startsWith(DEMO);
    await db.transactions.filter((t) => startsDemo(t.id) || startsDemo(t.debtId)).delete();
    await db.debts.filter((d) => startsDemo(d.id)).delete();
    // keep demo people only if the user attached real records to them
    const remaining = new Set((await db.debts.toArray()).map((d) => d.personId));
    await db.people.filter((p) => startsDemo(p.id) && !remaining.has(p.id)).delete();
  });
}

export async function hasDemoData(db: LedgerDB = defaultDb): Promise<boolean> {
  return (await db.debts.filter((d) => d.id.startsWith(DEMO)).count()) > 0;
}
