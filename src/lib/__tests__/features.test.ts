import { beforeAll, describe, expect, it } from "vitest";
import { pickToday, type TodayInput } from "../today";
import { buildNudge, waLink } from "../messages";
import { parseQuickEntry } from "../quick-entry";
import { projectDebtFree } from "../payoff";
import { buildViews } from "../ledger";
import type { Debt, Person, Txn } from "../types";

const today = "2026-12-08";
const R = (n: number) => n * 100;
const person = (id: string, name: string): Person => ({ id, name, createdAt: 1, updatedAt: 1 });
function debt(id: string, pid: string, direction: "owe" | "owed", amt: number, extra: Partial<Debt> = {}): Debt {
  return { id, personId: pid, direction, category: "Other", description: "", originalAmount: R(amt), dateCreated: "2026-10-01", status: "outstanding", createdAt: 1, updatedAt: 1, ...extra };
}
const tx = (id: string, d: Debt, type: Txn["type"], amt: number, date: string): Txn => ({ id, debtId: d.id, personId: d.personId, type, amount: R(amt), date, createdAt: 1 });
const base = (over: Partial<TodayInput> = {}): TodayInput => ({ mode: "both", views: [], gullaks: [], savingsTxns: [], streak: { current: 0, best: 0, depositedToday: false, last7: [] }, today, backupReminderDays: 7, now: Date.parse("2026-12-08T10:00:00Z"), ...over });

describe("today picker", () => {
  it("prioritises my late payment over everything", () => {
    const a = debt("a", "p1", "owe", 500, { dueDate: "2026-12-01" }), b = debt("b", "p2", "owed", 200, { dueDate: "2026-11-01" });
    const views = buildViews([person("p1", "Priya Nair"), person("p2", "Amit")], [a, b], [tx("1", a, "borrowed", 500, "2026-10-01"), tx("2", b, "lent", 200, "2026-10-01")], today);
    const t = pickToday(base({ views }));
    expect(t.kind).toBe("repay");
    expect(t.title).toContain("Priya");
    expect(t.title).toContain("7 days late");
  });
  it("suggests a nudge when someone owes me late", () => {
    const b = debt("b", "p2", "owed", 200, { dueDate: "2026-12-05" });
    const views = buildViews([person("p2", "Amit Verma")], [b], [tx("2", b, "lent", 200, "2026-10-01")], today);
    expect(pickToday(base({ views })).kind).toBe("nudge");
  });
  it("flags a payment due within 3 days", () => {
    const a = debt("a", "p1", "owe", 500, { dueDate: "2026-12-10" });
    const views = buildViews([person("p1", "Priya")], [a], [tx("1", a, "borrowed", 500, "2026-10-01")], today);
    const t = pickToday(base({ views }));
    expect(t.kind).toBe("due"); expect(t.title).toContain("in 2 days");
  });
  it("saving mode: asks to keep the streak; debt-only ignores savings", () => {
    const g = { id: "g", name: "Trip", emoji: "🏖️", reached: false } as never;
    const sav = base({ mode: "savings", gullaks: [g], savingsTxns: [{ id: "s", gullakId: "g", type: "deposit", amount: R(100), date: "2026-12-07", createdAt: 5 }], streak: { current: 4, best: 4, depositedToday: false, last7: [] } });
    const t = pickToday(sav);
    expect(t.kind).toBe("stash"); expect(t.title).toContain("4 days streak");
    expect(pickToday({ ...sav, mode: "debt" }).kind).not.toBe("stash");
  });
  it("first gullak, then all clear", () => {
    expect(pickToday(base({ mode: "savings" })).kind).toBe("first-gullak");
    expect(pickToday(base({ mode: "debt", views: buildViews([person("p", "A")], [debt("a", "p", "owe", 5)], [tx("1", debt("a", "p", "owe", 5), "borrowed", 5, "2026-12-01")], today) })).kind).toBe("clear");
  });
});

describe("messages", () => {
  it("builds all three tones with name, amount and reason", () => {
    for (const tone of ["friendly", "formal", "light"] as const) {
      const m = buildNudge(tone, { name: "Amit Verma", amount: "₹200", reason: "tickets", overdueDays: 3 });
      expect(m).toContain("Amit"); expect(m).toContain("₹200"); expect(m).toContain("tickets"); expect(m).toContain("3 days ago");
    }
  });
  it("makes wa.me links", () => {
    expect(waLink("98765 43210", "hi there")).toBe("https://wa.me/919876543210?text=hi%20there");
    expect(waLink("09876543210", "x")).toContain("919876543210");
    expect(waLink("+91 98765-43210", "x")).toContain("wa.me/919876543210");
    expect(waLink(undefined, "x")).toBe("https://wa.me/?text=x");
  });
});

describe("quick entry parser", () => {
  const cases: [string, object][] = [
    ["Gave Rahul 500 for lunch", { direction: "owed", name: "Rahul", amount: "500", description: "Lunch" }],
    ["I owe Priya ₹1.5k for rent", { direction: "owe", name: "Priya", amount: "1500", description: "Rent" }],
    ["Borrowed 2000 from Amit Verma", { direction: "owe", name: "Amit Verma", amount: "2000" }],
    ["Amit owes me 200 for tickets", { direction: "owed", name: "Amit", amount: "200", description: "Tickets" }],
    ["Rahul lent me 3,000", { direction: "owe", name: "Rahul", amount: "3000" }],
    ["lent meera 2 lakh", { direction: "owed", name: "Meera", amount: "200000" }],
  ];
  for (const [input, exp] of cases) it(input, () => expect(parseQuickEntry(input)).toMatchObject(exp));
  it("handles empty / junk", () => { expect(parseQuickEntry("")).toEqual({}); expect(parseQuickEntry("hello").amount).toBeUndefined(); });
});

describe("debt-free projection", () => {
  it("uses the last 90 days of repayments", () => {
    const a = debt("a", "p", "owe", 3000);
    const views = buildViews([person("p", "P")], [a], [tx("1", a, "borrowed", 3000, "2026-09-01"), tx("2", a, "repayment_made", 600, "2026-11-01"), tx("3", a, "repayment_made", 300, "2026-12-01")], today);
    const d = projectDebtFree(views, today)!;
    expect(d.pct).toBeCloseTo(0.3);
    expect(d.monthlyPace).toBe(R(300)); // 900 over 3 months
    expect(d.months).toBe(7); // 2100 left / 300
    expect(d.date).toBe("2027-07-08");
  });
  it("null without owe records; no date without recent repayments", () => {
    expect(projectDebtFree([], today)).toBeNull();
    const a = debt("a", "p", "owe", 100);
    expect(projectDebtFree(buildViews([person("p", "P")], [a], [tx("1", a, "borrowed", 100, "2026-01-01")], today), today)!.date).toBeNull();
  });
});

describe("pin lock", () => {
  beforeAll(() => {
    const store = new Map<string, string>();
    (globalThis as unknown as { localStorage: Storage }).localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v), removeItem: (k) => void store.delete(k), clear: () => store.clear(), key: () => null, length: 0 };
  });
  it("hashes, verifies, never stores the PIN, and rate-limits", async () => {
    const lock = await import("../lock");
    await lock.setPin("4821");
    expect(lock.hasPin()).toBe(true);
    expect(localStorage.getItem("servare:pin")).not.toContain("4821");
    expect(await lock.verifyPin("0000")).toBe(false);
    expect(await lock.verifyPin("4821")).toBe(true);
    const now = Date.now();
    for (let i = 0; i < 5; i++) await lock.verifyPin("1111", now);
    expect(lock.lockoutRemaining(now)).toBeGreaterThan(0);
    expect(await lock.verifyPin("4821", now)).toBe(false); // locked out even with the right PIN
    expect(await lock.verifyPin("4821", now + 120_000)).toBe(true);
    await expect(lock.setPin("12")).rejects.toThrow();
    lock.clearPin(); expect(lock.hasPin()).toBe(false);
  });
});
