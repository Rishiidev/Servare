import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { LedgerDB } from "../db";
import { createOps, LedgerError } from "../db/ops";
import { clearAllData, exportBackup, parseBackup, restoreBackup } from "../db/backup";
import { buildViews, computeTotals } from "../ledger";
import { formatINR, toPaise } from "../money";
import { buildTransactionsCsv } from "../csv";
import { loadDemoData, removeDemoData } from "../db/demo";
import { buildGullakViews, computeStreak, milestoneOf, savingsTotals } from "../savings";
import { buildSavingsCsv } from "../csv";

const db = new LedgerDB("test-ledger");
const ops = createOps(db);
const today = "2026-12-08";
const base = { category: "Personal Loan", description: "x", date: today };

async function load() {
  const [p, d, t] = await Promise.all([db.people.toArray(), db.debts.toArray(), db.transactions.toArray()]);
  const views = buildViews(p, d, t, today);
  return { views, totals: computeTotals(views), people: p, debts: d, txns: t };
}
const R = (n: number) => n * 100;

beforeEach(async () => { await clearAllData(db); });

describe("money", () => {
  it("parses rupees to integer paise without float error", () => {
    expect(toPaise("1,000")).toBe(100000);
    expect(toPaise("0.10")).toBe(10);
    expect(toPaise("19.99")).toBe(1999);
    expect(toPaise("0")).toBeNull();
    expect(toPaise("-5")).toBeNull();
    expect(toPaise("1.234")).toBeNull();
    expect(toPaise("abc")).toBeNull();
  });
  it("formats with Indian grouping", () => {
    expect(formatINR(R(100000))).toBe("₹1,00,000");
    expect(formatINR(R(500))).toBe("₹500");
    expect(formatINR(12345)).toBe("₹123.45");
  });
});

describe("QA scenarios", () => {
  it("1: ₹1,000 debt, repay ₹300 → ₹700 outstanding", async () => {
    const id = await ops.createRecord({ ...base, name: "Rahul", direction: "owe", amount: R(1000) });
    await ops.addRepayment(id, R(300), today);
    const { views, totals } = await load();
    expect(views[0].outstanding).toBe(R(700));
    expect(views[0].status).toBe("partial");
    expect(totals.totalOwe).toBe(R(700));
    expect(totals.repaid).toBe(R(300));
  });
  it("2: ₹500 receivable, receive ₹200 → ₹300", async () => {
    const id = await ops.createRecord({ ...base, name: "Amit", direction: "owed", amount: R(500) });
    await ops.addRepayment(id, R(200), today);
    const { views, totals } = await load();
    expect(views[0].outstanding).toBe(R(300));
    expect(totals.totalOwed).toBe(R(300));
    expect(totals.received).toBe(R(200));
    expect(totals.repaid).toBe(0);
  });
  it("3: same person, both directions stay independent (no netting)", async () => {
    await ops.createRecord({ ...base, name: "Rahul", direction: "owe", amount: R(500) });
    await ops.createRecord({ ...base, name: "rahul ", direction: "owed", amount: R(200) });
    const { views, totals, people } = await load();
    expect(people).toHaveLength(1); // same person reused
    expect(views).toHaveLength(2);
    expect(totals.totalOwe).toBe(R(500));
    expect(totals.totalOwed).toBe(R(200));
    expect(totals.net).toBe(R(-300));
  });
  it("3b: two records, same person, same direction are never merged", async () => {
    await ops.createRecord({ ...base, name: "Rahul", direction: "owe", amount: R(500) });
    await ops.createRecord({ ...base, name: "Rahul", direction: "owe", amount: R(500) });
    expect((await load()).views).toHaveLength(2);
  });
  it("4: settled debt leaves outstanding totals but stays in history", async () => {
    const id = await ops.createRecord({ ...base, name: "Rahul", direction: "owe", amount: R(500) });
    await ops.settleInFull(id, today);
    const { views, totals, txns } = await load();
    expect(views[0].status).toBe("settled");
    expect(views[0].outstanding).toBe(0);
    expect(totals.totalOwe).toBe(0);
    expect(totals.repaid).toBe(R(500));
    expect(txns.map((t) => t.type).sort()).toEqual(["borrowed", "repayment_made"]);
  });
  it("5: write-off is not a repayment", async () => {
    const id = await ops.createRecord({ ...base, name: "Amit", direction: "owed", amount: R(500) });
    await ops.writeOff(id, today);
    const { views, totals, txns } = await load();
    expect(views[0].status).toBe("written_off");
    expect(totals.totalOwed).toBe(0);
    expect(totals.received).toBe(0);
    expect(txns.some((t) => t.type === "write_off" && t.amount === R(500))).toBe(true);
  });
  it("6: export → clear → restore round-trips everything", async () => {
    await loadDemoData(db);
    const a = await load();
    const file = await exportBackup(db);
    const parsed = parseBackup(JSON.stringify(file));
    expect(parsed.ok).toBe(true);
    await clearAllData(db);
    expect((await load()).views).toHaveLength(0);
    if (parsed.ok) await restoreBackup(parsed.file, db);
    const b = await load();
    expect(b.totals).toEqual(a.totals);
    expect(b.txns.length).toBe(a.txns.length);
    expect(b.views.map((v) => [v.id, v.outstanding, v.status]).sort()).toEqual(a.views.map((v) => [v.id, v.outstanding, v.status]).sort());
  });
});

describe("rules & validation", () => {
  it("rejects repayment above outstanding, zero and negative amounts", async () => {
    const id = await ops.createRecord({ ...base, name: "A", direction: "owe", amount: R(100) });
    await expect(ops.addRepayment(id, R(101), today)).rejects.toBeInstanceOf(LedgerError);
    await expect(ops.addRepayment(id, 0, today)).rejects.toBeInstanceOf(LedgerError);
    await expect(ops.addRepayment(id, -5, today)).rejects.toBeInstanceOf(LedgerError);
    await expect(ops.createRecord({ ...base, name: "B", direction: "owe", amount: 0 })).rejects.toBeInstanceOf(LedgerError);
    expect((await load()).views[0].outstanding).toBe(R(100));
  });
  it("adjustment workflow allows increasing, then repaying more", async () => {
    const id = await ops.createRecord({ ...base, name: "A", direction: "owe", amount: R(100) });
    await expect(ops.adjust(id, R(50), "increase", today, "")).rejects.toBeInstanceOf(LedgerError); // note required
    await ops.adjust(id, R(50), "increase", today, "interest");
    await ops.addRepayment(id, R(150), today);
    expect((await load()).views[0].status).toBe("settled");
  });
  it("a settled record reopens when the balance is increased", async () => {
    const id = await ops.createRecord({ ...base, name: "A", direction: "owed", amount: R(100) });
    await ops.settleInFull(id, today);
    await ops.adjust(id, R(10), "increase", today, "forgot a part");
    const v = (await load()).views[0];
    expect(v.outstanding).toBe(R(10));
    expect(v.status).toBe("partial");
  });
  it("cannot repay a closed record", async () => {
    const id = await ops.createRecord({ ...base, name: "A", direction: "owe", amount: R(100) });
    await ops.writeOff(id, today);
    await expect(ops.addRepayment(id, R(1), today)).rejects.toBeInstanceOf(LedgerError);
    await expect(ops.writeOff(id, today)).rejects.toBeInstanceOf(LedgerError);
  });
  it("delete removes record + ledger; deletePerson cascades", async () => {
    const id = await ops.createRecord({ ...base, name: "A", direction: "owe", amount: R(100) });
    await ops.addRepayment(id, R(10), today);
    await ops.deleteRecord(id);
    let s = await load();
    expect(s.views).toHaveLength(0);
    expect(s.txns).toHaveLength(0);
    await ops.createRecord({ ...base, name: "A", direction: "owe", amount: R(100) });
    await ops.deletePerson(s.people[0].id);
    s = await load();
    expect([s.people.length, s.debts.length, s.txns.length]).toEqual([0, 0, 0]);
  });
  it("rejects a corrupt / tampered backup", async () => {
    await loadDemoData(db);
    const file = await exportBackup(db);
    const bad = JSON.parse(JSON.stringify(file));
    bad.data.transactions[1].amount += 100;
    expect(parseBackup(JSON.stringify(bad)).ok).toBe(false);
    const bad2 = JSON.parse(JSON.stringify(file));
    bad2.data.transactions.pop();
    expect(parseBackup(JSON.stringify(bad2)).ok).toBe(false);
    expect(parseBackup("not json").ok).toBe(false);
    expect(parseBackup("{}").ok).toBe(false);
  });
  it("CSV has one row per ledger entry and escapes formulas", async () => {
    await ops.createRecord({ ...base, name: "=cmd|x", description: 'say "hi", ok', direction: "owe", amount: R(5) });
    const csv = buildTransactionsCsv((await load()).views);
    expect(csv.split("\r\n")).toHaveLength(2);
    expect(csv).toContain("'=cmd|x");
    expect(csv).toContain('"say ""hi"", ok"');
  });
  it("demo data can be loaded and fully removed", async () => {
    await loadDemoData(db);
    expect((await load()).views.length).toBeGreaterThan(0);
    await removeDemoData(db);
    const s = await load();
    expect([s.people.length, s.debts.length, s.txns.length]).toEqual([0, 0, 0]);
  });
});

describe("savings (gullak)", () => {
  const loadSav = async () => { const [g, t] = await Promise.all([db.gullaks.toArray(), db.savingsTxns.toArray()]); const views = buildGullakViews(g, t); return { views, txns: t, totals: savingsTotals(views) }; };
  const mk = (name = "Trip", target?: number) => ops.createGullak({ name, emoji: "🏖️", color: "sky", target, opening: undefined, date: today });

  it("balance = deposits − withdrawals, derived from the ledger", async () => {
    const id = await mk("Trip", R(1000));
    await ops.deposit(id, R(400), today); await ops.deposit(id, R(100), today); await ops.withdraw(id, R(150), today, "oops");
    const { views, totals } = await loadSav();
    expect(views[0].balance).toBe(R(350));
    expect(views[0].progress).toBeCloseTo(0.35);
    expect(totals).toEqual({ saved: R(350), deposited: R(500), withdrawn: R(150) });
  });
  it("blocks over-withdrawal, bad amounts and duplicate names", async () => {
    const id = await mk("Trip");
    await ops.deposit(id, R(100), today);
    await expect(ops.withdraw(id, R(101), today)).rejects.toBeInstanceOf(LedgerError);
    await expect(ops.deposit(id, 0, today)).rejects.toBeInstanceOf(LedgerError);
    await expect(ops.deposit(id, -1, today)).rejects.toBeInstanceOf(LedgerError);
    await expect(mk("  trip ")).rejects.toBeInstanceOf(LedgerError);
    expect((await loadSav()).views[0].balance).toBe(R(100));
  });
  it("opening balance becomes a ledger deposit; delete cascades", async () => {
    const id = await ops.createGullak({ name: "Phone", emoji: "📱", color: "violet", target: R(500), opening: R(50), date: today });
    expect((await loadSav()).txns).toHaveLength(1);
    await ops.deleteGullak(id);
    const s = await loadSav();
    expect([s.views.length, s.txns.length]).toEqual([0, 0]);
  });
  it("streak counts consecutive deposit days; survives until end of next day", () => {
    const t = (date: string) => ({ id: date, gullakId: "g", type: "deposit" as const, amount: 100, date, createdAt: 1 });
    expect(computeStreak([t("2026-12-08"), t("2026-12-07"), t("2026-12-06"), t("2026-12-03")], today).current).toBe(3);
    expect(computeStreak([t("2026-12-07"), t("2026-12-06")], today)).toMatchObject({ current: 2, depositedToday: false });
    expect(computeStreak([t("2026-12-05")], today).current).toBe(0);
    expect(computeStreak([t("2026-12-01"), t("2026-12-02"), t("2026-12-03"), t("2026-12-08")], today)).toMatchObject({ current: 1, best: 3 });
  });
  it("milestones", () => { expect([0.1, 0.25, 0.6, 0.99, 1].map(milestoneOf)).toEqual([0, 25, 50, 75, 100]); });
  it("backup round-trips savings and rejects negative savings ledgers", async () => {
    await loadDemoData(db);
    const a = await loadSav();
    expect(a.views.length).toBe(3);
    const file = await exportBackup(db);
    const parsed = parseBackup(JSON.stringify(file));
    expect(parsed.ok).toBe(true);
    await clearAllData(db);
    if (parsed.ok) await restoreBackup(parsed.file, db);
    const b = await loadSav();
    expect(b.totals).toEqual(a.totals);
    const bad = JSON.parse(JSON.stringify(file));
    bad.data.savingsTransactions.find((x: { type: string }) => x.type === "withdrawal").amount = 99999999;
    expect(parseBackup(JSON.stringify(bad)).ok).toBe(false);
    expect(buildSavingsCsv(b.views).split("\r\n").length).toBe(b.txns.length + 1);
  });
  it("old (pre-savings) backups still restore", async () => {
    await ops.createRecord({ ...base, name: "A", direction: "owe", amount: R(10) });
    const file = JSON.parse(JSON.stringify(await exportBackup(db)));
    delete file.data.gullaks; delete file.data.savingsTransactions; delete file.counts.gullaks; delete file.counts.savingsTransactions;
    expect(parseBackup(JSON.stringify(file)).ok).toBe(true);
  });
});
