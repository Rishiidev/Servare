"use client";
import { useState, useSyncExternalStore } from "react";
import { Share, SquarePlus, X, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { EvilButton } from "@/components/ui/evil-button";
import { Card } from "@/components/ui/card";
import { ResponsiveModal } from "@/components/common/responsive-modal";
import { useLedger } from "@/hooks/use-ledger";
import { IS_DEMO } from "@/lib/demo-mode";
import { canPrompt, dismissInstall, installDismissed, isIOS, isStandalone, promptInstall, subscribeInstall } from "@/lib/install";

/** Offers to install after the user has real data (2+ entries), never before. */
export function InstallCard({ always }: { always?: boolean }) {
  const { txns, savingsTxns } = useLedger();
  const [help, setHelp] = useState(false);
  const can = useSyncExternalStore(subscribeInstall, canPrompt, () => false);
  const dismissed = useSyncExternalStore(subscribeInstall, installDismissed, () => true);
  const standalone = useSyncExternalStore(subscribeInstall, isStandalone, () => true);
  const ios = useSyncExternalStore(subscribeInstall, isIOS, () => false);
  if (IS_DEMO || standalone) return null;
  const eligible = always || (txns.length + savingsTxns.length >= 2 && !dismissed);
  if (!eligible || !(can || ios)) return null;

  async function install() {
    if (can) { if (await promptInstall()) toast.success("Servare installed"); } else setHelp(true);
  }
  return (
    <>
      <Card className="gap-3 py-4">
        <div className="flex items-start gap-3 px-4">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand text-brand-ink"><Smartphone className="size-5" /></span>
          <div className="min-w-0 flex-1"><p className="font-semibold">Install Servare</p><p className="text-sm text-muted-foreground">Open it like an app, full screen, and use it offline.</p></div>
          {!always && <button aria-label="Dismiss" className="rounded-full p-1 text-muted-foreground hover:bg-accent" onClick={dismissInstall}><X className="size-4" /></button>}
        </div>
        <div className="px-4"><EvilButton size="sm" onClick={() => void install()}>Install app</EvilButton></div>
      </Card>
      <ResponsiveModal open={help} onOpenChange={setHelp} title="Install on iPhone" description="Safari adds apps to your home screen from the Share menu."
        footer={<EvilButton block onClick={() => setHelp(false)}>Got it</EvilButton>}>
        <ol className="grid gap-4 text-sm">
          <li className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-xl bg-secondary"><Share className="size-4" /></span>Tap the <b>Share</b> button in Safari’s toolbar.</li>
          <li className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-xl bg-secondary"><SquarePlus className="size-4" /></span>Choose <b>Add to Home Screen</b>.</li>
          <li className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-xl bg-brand text-brand-ink text-base">✓</span>Tap <b>Add</b>. Servare opens full screen from your home screen.</li>
        </ol>
      </ResponsiveModal>
    </>
  );
}
