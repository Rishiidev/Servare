import { addDays, differenceInCalendarDays, parseISO } from "date-fns";
import { formatINR } from "./money";
import { isActive } from "./ledger";
import { showsDebt, showsSavings } from "./mode";
import type { AppMode, DebtView, GullakView, SavingsTxn } from "./types";
import type { Streak } from "./savings";

export type TodayAction =
  | { kind: "repay"; debtId: string; title: string; body: string; cta: string; tone: "urgent" }
  | { kind: "nudge"; debtId: string; title: string; body: string; cta: string; tone: "info" }
  | { kind: "due"; debtId: string; title: string; body: string; cta: string; tone: "info" }
  | { kind: "stash"; gullakId: string; amount: number; title: string; body: string; cta: string; tone: "good" }
  | { kind: "first-gullak"; title: string; body: string; cta: string; tone: "good" }
  | { kind: "first-record"; title: string; body: string; cta: string; tone: "good" }
  | { kind: "backup"; title: string; body: string; cta: string; tone: "info" }
  | { kind: "clear"; title: string; body: string; cta: ""; tone: "good" };

export interface TodayInput {
  mode: AppMode | null | undefined;
  views: DebtView[];
  gullaks: GullakView[];
  savingsTxns: SavingsTxn[];
  streak: Streak;
  today: string;
  lastBackupAt?: number;
  backupReminderDays: number;
  now: number;
}

const days = (n: number) => `${n} day${n === 1 ? "" : "s"}`;
const first = (name?: string) => (name ?? "them").trim().split(/\s+/)[0];

/** The single most useful thing to do right now. Priority: I'm late > they're late > due soon > keep streak > get started > back up. */
export function pickToday(i: TodayInput): TodayAction {
  const debt = showsDebt(i.mode), sav = showsSavings(i.mode);
  const active = i.views.filter((v) => isActive(v.status));

  if (debt) {
    const lateOwe = active.filter((v) => v.direction === "owe" && v.overdue).sort((a, b) => (a.dueDate! < b.dueDate! ? -1 : 1))[0];
    if (lateOwe) {
      const d = differenceInCalendarDays(parseISO(i.today), parseISO(lateOwe.dueDate!));
      return { kind: "repay", debtId: lateOwe.id, tone: "urgent", title: `${formatINR(lateOwe.outstanding)} to ${first(lateOwe.person?.name)} is ${days(d)} late`, body: "Pay it back or part of it, and clear your mind.", cta: "Record repayment" };
    }
    const lateOwed = active.filter((v) => v.direction === "owed" && v.overdue).sort((a, b) => (a.dueDate! < b.dueDate! ? -1 : 1))[0];
    if (lateOwed) {
      const d = differenceInCalendarDays(parseISO(i.today), parseISO(lateOwed.dueDate!));
      return { kind: "nudge", debtId: lateOwed.id, tone: "info", title: `${first(lateOwed.person?.name)} is ${days(d)} past due on ${formatINR(lateOwed.outstanding)}`, body: "A kind, short message usually does the trick.", cta: "Send a gentle reminder" };
    }
    const soon = active.filter((v) => v.direction === "owe" && v.dueDate && v.dueDate >= i.today && v.dueDate <= addDaysISO(i.today, 3)).sort((a, b) => (a.dueDate! < b.dueDate! ? -1 : 1))[0];
    if (soon) {
      const d = differenceInCalendarDays(parseISO(soon.dueDate!), parseISO(i.today));
      return { kind: "due", debtId: soon.id, tone: "info", title: `${formatINR(soon.outstanding)} due to ${first(soon.person?.name)} ${d === 0 ? "today" : `in ${days(d)}`}`, body: "Settle it now and stay ahead.", cta: "Record repayment" };
    }
  }

  if (sav) {
    if (i.gullaks.length > 0 && !i.streak.depositedToday) {
      const last = [...i.savingsTxns].filter((t) => t.type === "deposit").sort((a, b) => b.createdAt - a.createdAt)[0];
      const target = i.gullaks.find((g) => g.id === last?.gullakId && !g.reached) ?? i.gullaks.find((g) => !g.reached) ?? i.gullaks[0];
      const amount = Math.max(5000, Math.min(100000, Math.round((last?.amount ?? 10000) / 5000) * 5000));
      return {
        kind: "stash", gullakId: target.id, amount, tone: "good",
        title: i.streak.current > 0 ? `Keep your ${days(i.streak.current)} streak alive` : "Start a saving streak today",
        body: `Stash ${formatINR(amount)} into ${target.emoji} ${target.name} with one tap.`, cta: `Stash ${formatINR(amount)}`,
      };
    }
    if (i.gullaks.length === 0) return { kind: "first-gullak", tone: "good", title: "Create your first gullak", body: "Pick a goal and watch it fill up. It takes ten seconds.", cta: "New gullak" };
  }
  if (debt && i.views.length === 0 && !sav) return { kind: "first-record", tone: "good", title: "Add your first record", body: "Track who owes whom, in either direction.", cta: "Add record" };

  const entries = i.views.reduce((a, v) => a + v.txns.length, 0) + i.savingsTxns.length;
  if (entries >= 8 && i.backupReminderDays !== 0 && (!i.lastBackupAt || i.now - i.lastBackupAt > i.backupReminderDays * 86_400_000))
    return { kind: "backup", tone: "info", title: "Back up your data", body: "Everything lives only on this device. A backup takes two taps.", cta: "Back up now" };

  return { kind: "clear", tone: "good", title: "You’re all caught up", body: sav && i.streak.depositedToday ? "Saved today. See you tomorrow." : "Nothing needs your attention right now.", cta: "" };
}

function addDaysISO(iso: string, n: number): string {
  const d = addDays(parseISO(iso), n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
