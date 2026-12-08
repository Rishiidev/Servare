import { toast } from "sonner";
import { ops } from "@/lib/db/ops";
import { milestoneOf } from "@/lib/savings";
import { celebrate, haptic, playCoins } from "@/lib/feedback";
import { formatINR } from "@/lib/money";
import { todayISO } from "@/lib/dates";
import type { GullakView } from "@/lib/types";

/** Deposit with all the feedback: haptic, milestone/streak confetti, and a one-tap Undo. */
export async function stashDeposit(g: GullakView, amount: number, date: string, streakBefore: { current: number; depositedToday: boolean }, notes?: string, undoable = true) {
  const t = await ops.deposit(g.id, amount, date, notes);
  playCoins(amount);
  const before = milestoneOf(g.progress);
  const afterProgress = g.target ? Math.min(1, (g.balance + amount) / g.target) : 0;
  const after = milestoneOf(afterProgress);
  const newStreak = !streakBefore.depositedToday && date === todayISO() ? streakBefore.current + 1 : null;
  const action = undoable ? { label: "Undo", onClick: () => { void ops.undoSavingsTxn(t.id); haptic(8); } } : undefined;
  if (g.target && after === 100 && before < 100) {
    celebrate("big");
    toast.success(`🎉 ${g.name} goal reached!`, { description: `${formatINR(g.balance + amount)} saved. You did it.`, action });
  } else if (g.target && after > before) {
    celebrate("small");
    toast.success(`${g.emoji} ${after}% of ${g.name}!`, { description: `+${formatINR(amount)} stashed`, action });
  } else if (newStreak && newStreak >= 2 && (newStreak === 3 || newStreak % 7 === 0)) {
    celebrate("small");
    toast.success(`🔥 ${newStreak}-day streak!`, { description: `+${formatINR(amount)} in ${g.name}`, action });
  } else {
    haptic(15);
    toast.success(`+${formatINR(amount)} in ${g.emoji} ${g.name}`, { description: newStreak ? `🔥 Streak: ${newStreak} day${newStreak === 1 ? "" : "s"}` : undefined, action });
  }
  return t;
}
