"use client";
import { useEffect, useMemo, useState } from "react";
import { Copy, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { differenceInCalendarDays, parseISO } from "date-fns";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { EvilButton } from "@/components/ui/evil-button";
import { ResponsiveModal } from "@/components/common/responsive-modal";
import { useLedger } from "@/hooks/use-ledger";
import { useUI } from "@/hooks/use-ui";
import { useOnline } from "@/hooks/use-online";
import { buildNudge, TONE_LABEL, waLink, type Tone } from "@/lib/messages";
import { formatDate } from "@/lib/dates";
import { formatINR } from "@/lib/money";
import { cn } from "@/lib/utils";

export function NudgeModal() {
  const { nudgeId, closeNudge } = useUI();
  return nudgeId ? <Nudge key={nudgeId} onClose={closeNudge} /> : null;
}

function Nudge({ onClose }: { onClose: () => void }) {
  const { nudgeId } = useUI();
  const { views, today } = useLedger();
  const v = views.find((x) => x.id === nudgeId);
  const online = useOnline();
  const [open, setOpen] = useState(true);
  const [tone, setTone] = useState<Tone>("friendly");
  const generated = useMemo(() => v ? buildNudge(tone, {
    name: v.person?.name ?? "", amount: formatINR(v.outstanding), reason: v.description && v.description.length <= 28 && v.description.split(/\s+/).length <= 4 ? v.description.toLowerCase() : undefined,
    overdueDays: v.overdue && v.dueDate ? differenceInCalendarDays(parseISO(today), parseISO(v.dueDate)) : undefined,
    dueDate: !v.overdue && v.dueDate ? formatDate(v.dueDate) : undefined, partial: v.repaid > 0,
  }) : "", [v, tone, today]);
  const [custom, setCustom] = useState<string | null>(null); // user-edited text; null = use the generated one
  const text = custom ?? generated;
  useEffect(() => { if (!open) { const t = setTimeout(onClose, 250); return () => clearTimeout(t); } }, [open, onClose]);
  if (!v) return null;

  return (
    <ResponsiveModal open={open} onOpenChange={setOpen} title="Send a gentle reminder"
      description={`Pre-written message for ${v.person?.name ?? "them"}. It opens in WhatsApp; nothing is sent until you press send there.`}
      footer={<>
        <EvilButton block size="lg" onClick={() => { window.open(waLink(v.person?.mobile, text), "_blank", "noopener"); setOpen(false); }}><MessageCircle />Open in WhatsApp</EvilButton>
        <Button type="button" variant="outline" onClick={async () => { try { await navigator.clipboard.writeText(text); toast.success("Message copied"); } catch { toast.error("Couldn’t copy. Select the text and copy it."); } }}><Copy />Copy message</Button>
      </>}>
      <div className="grid grid-cols-1 gap-4">
        <div role="radiogroup" aria-label="Tone" className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1">
          {(Object.keys(TONE_LABEL) as Tone[]).map((k) => (
            <button key={k} type="button" role="radio" aria-checked={tone === k} onClick={() => { setTone(k); setCustom(null); }} className={cn("rounded-lg px-2 py-2 text-sm font-medium transition", tone === k ? "bg-card shadow-sm" : "text-muted-foreground")}>{TONE_LABEL[k]}</button>
          ))}
        </div>
        <Textarea rows={6} value={text} onChange={(e) => setCustom(e.target.value)} aria-label="Message" className="text-[15px] leading-relaxed" />
        {!online && <p className="rounded-xl bg-warn-soft p-3 text-xs text-warn">You’re offline. You can write and copy the message now; opening WhatsApp needs internet.</p>}
        {!v.person?.mobile && <p className="text-xs text-muted-foreground">No mobile number saved for {v.person?.name}. WhatsApp will ask you to pick a contact.</p>}
      </div>
    </ResponsiveModal>
  );
}
