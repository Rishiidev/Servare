"use client";
import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { AlertTriangle, CalendarClock, CheckCircle2, MessageCircle, PiggyBank, Sparkles, Undo2, DatabaseBackup, Plus } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { EvilButton } from "@/components/ui/evil-button";
import { Card } from "@/components/ui/card";
import { stashDeposit } from "@/components/savings/actions";
import { useLedger } from "@/hooks/use-ledger";
import { useUI } from "@/hooks/use-ui";
import { pickToday } from "@/lib/today";
import { useAppMode } from "@/lib/mode";
import { LedgerError } from "@/lib/db/ops";
import { cn } from "@/lib/utils";

const ICON = { repay: AlertTriangle, nudge: MessageCircle, due: CalendarClock, stash: PiggyBank, "first-gullak": Sparkles, "first-record": Plus, backup: DatabaseBackup, clear: CheckCircle2 } as const;

/** The one thing worth doing right now. */
export function TodayCard() {
  const mode = useAppMode();
  const { views, gullaks, savingsTxns, streak, today, lastBackupAt, backupReminderDays, loading } = useLedger();
  const { openRepay, openNudge, openGullakForm, openAdd } = useUI();
  const router = useRouter();
  const [now] = useState(() => Date.now());
  const t = useMemo(() => pickToday({ mode, views, gullaks, savingsTxns, streak, today, lastBackupAt, backupReminderDays, now }), [mode, views, gullaks, savingsTxns, streak, today, lastBackupAt, backupReminderDays, now]);
  if (loading) return null;
  const Icon = ICON[t.kind];
  const urgent = t.tone === "urgent";

  async function act() {
    switch (t.kind) {
      case "repay": case "due": openRepay({ debtId: t.debtId }); break;
      case "nudge": openNudge(t.debtId); break;
      case "first-gullak": openGullakForm(); break;
      case "first-record": openAdd(); break;
      case "stash": {
        const g = gullaks.find((x) => x.id === t.gullakId);
        if (g) try { await stashDeposit(g, t.amount, today, streak); } catch (e) { toast.error(e instanceof LedgerError ? e.message : "Could not save."); }
        break;
      }
    }
  }

  return (
    <motion.section aria-label="Today" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <Card className={cn("gap-3 border-0 py-5 shadow-sm", urgent ? "bg-owe-soft" : t.kind === "clear" ? "bg-card border" : "bg-brand/60 dark:bg-brand/15")}>
        <div className="flex items-start gap-3.5 px-5">
          <span className={cn("grid size-11 shrink-0 place-items-center rounded-2xl", urgent ? "bg-owe text-white" : "bg-brand-ink text-brand")}><Icon className="size-5" /></span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">Today</p>
            <p className="text-[17px] leading-snug font-semibold" data-testid="today-title">{t.title}</p>
            <p className="mt-0.5 text-sm text-muted-foreground">{t.body}</p>
          </div>
        </div>
        {t.kind === "backup" ? (
          <div className="px-5"><EvilButton size="sm" onClick={() => router.push("/settings/#backup")}>{t.cta}</EvilButton></div>
        ) : t.cta ? (
          <div className="px-5"><EvilButton size="sm" tone={urgent ? "danger" : "ink"} onClick={() => void act()}>{t.kind === "repay" || t.kind === "due" ? <Undo2 /> : null}{t.cta}</EvilButton></div>
        ) : null}
      </Card>
    </motion.section>
  );
}
