"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Download, Share2 } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { EvilButton } from "@/components/ui/evil-button";
import { ResponsiveModal } from "@/components/common/responsive-modal";
import { useLedger } from "@/hooks/use-ledger";
import { useUI } from "@/hooks/use-ui";
import { DEFAULT_THANKS } from "@/lib/messages";
import { formatINR } from "@/lib/money";
import { APP_NAME } from "@/lib/constants";

const W = 1080, H = 1350;

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const lines: string[] = []; let line = "";
  for (const w of text.split(/\s+/)) { const t = line ? line + " " + w : w; if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
  if (line) lines.push(line); return lines;
}

/** Draws the shareable card (4:5, brand colours). Everything is rendered locally on a canvas. */
export async function drawThanksCard(canvas: HTMLCanvasElement, o: { name: string; message: string; amount?: string; date: string }, markImg: HTMLImageElement | null) {
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#92fe61"; c.fillRect(0, 0, W, H);
  // soft shapes
  c.fillStyle = "rgba(16,60,40,0.07)"; c.beginPath(); c.arc(W - 60, 120, 340, 0, 7); c.fill(); c.beginPath(); c.arc(40, H - 80, 260, 0, 7); c.fill();
  const ink = "#103c28"; c.fillStyle = ink; c.textBaseline = "alphabetic";
  const sans = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", "Segoe UI", Roboto, sans-serif';
  if (markImg) { const t = document.createElement("canvas"); t.width = 160; t.height = 160; const tc = t.getContext("2d")!; tc.drawImage(markImg, 0, 0, 160, 160); tc.globalCompositeOperation = "source-in"; tc.fillStyle = ink; tc.fillRect(0, 0, 160, 160); c.drawImage(t, 90, 90); }
  c.font = `600 40px ${sans}`; c.fillText("With gratitude", 90, 340);
  c.font = `800 118px ${sans}`;
  const nameLines = wrap(c, `Thank you, ${o.name.trim().split(/\s+/)[0]}.`, W - 180);
  let y = 480; for (const l of nameLines) { c.fillText(l, 90, y); y += 128; }
  c.font = `500 50px ${sans}`; c.fillStyle = "#1b4a34";
  y += 20; for (const l of wrap(c, o.message, W - 200).slice(0, 7)) { c.fillText(l, 90, y); y += 70; }
  if (o.amount) { y += 40; c.fillStyle = ink; c.font = `700 64px ${sans}`; c.fillText(`${o.amount} returned with thanks`, 90, y); }
  c.fillStyle = ink; c.font = `600 38px ${sans}`; c.fillText(o.date, 90, H - 130);
  c.font = `500 34px ${sans}`; c.globalAlpha = 0.7; c.fillText(`Kept with ${APP_NAME}`, 90, H - 80); c.globalAlpha = 1;
}

export function GratitudeModal() {
  const { thanksId, closeThanks } = useUI();
  return thanksId ? <Thanks key={thanksId} onClose={closeThanks} /> : null;
}

function Thanks({ onClose }: { onClose: () => void }) {
  const { thanksId } = useUI();
  const { views } = useLedger();
  const v = views.find((x) => x.id === thanksId);
  const [open, setOpen] = useState(true);
  const [message, setMessage] = useState(DEFAULT_THANKS);
  const [showAmount, setShowAmount] = useState(false);
  const ref = useRef<HTMLCanvasElement>(null);
  const mark = useRef<HTMLImageElement | null>(null);
  useEffect(() => { if (!open) { const t = setTimeout(onClose, 250); return () => clearTimeout(t); } }, [open, onClose]);

  const render = useCallback(async () => {
    if (!ref.current || !v) return;
    if (!mark.current) { const img = new Image(); img.src = `${process.env.NEXT_PUBLIC_DEMO === "1" ? "/demo" : ""}/brand/mark.png`; await new Promise((r) => { img.onload = r; img.onerror = r; }); mark.current = img; }
    await drawThanksCard(ref.current, { name: v.person?.name ?? "friend", message, amount: showAmount ? formatINR(v.repaid || v.opening) : undefined, date: format(new Date(), "d MMMM yyyy") }, mark.current);
  }, [v, message, showAmount]);
  useEffect(() => { const id = setTimeout(() => void render(), 120); return () => clearTimeout(id); }, [render]);
  if (!v) return null;

  const blob = () => new Promise<Blob | null>((r) => ref.current?.toBlob(r, "image/png"));
  const file = async () => { const b = await blob(); return b ? new File([b], `thank-you-${(v.person?.name ?? "friend").split(" ")[0].toLowerCase()}.png`, { type: "image/png" }) : null; };

  async function share() {
    const f = await file(); if (!f) return;
    try {
      if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f], text: message }); return; }
    } catch (e) { if ((e as Error).name === "AbortError") return; }
    download(f);
  }
  function download(f: File) { const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast.success("Card saved to your device"); }

  return (
    <ResponsiveModal open={open} onOpenChange={setOpen} title={`Say thank you to ${v.person?.name?.split(" ")[0] ?? "them"}`}
      description="A card made on your device. Share it anywhere, or save the image."
      footer={<>
        <EvilButton block size="lg" onClick={() => void share()}><Share2 />Share card</EvilButton>
        <Button type="button" variant="outline" onClick={async () => { const f = await file(); if (f) download(f); }}><Download />Save image</Button>
      </>}>
      <div className="grid grid-cols-1 gap-4">
        <canvas ref={ref} aria-label="Thank-you card preview" className="mx-auto w-full max-w-[280px] rounded-2xl border shadow-md" style={{ aspectRatio: `${W}/${H}` }} />
        <Textarea rows={3} value={message} onChange={(e) => setMessage(e.target.value)} aria-label="Card message" maxLength={200} />
        <div className="flex items-center justify-between rounded-xl bg-muted/60 px-4 py-3"><Label htmlFor="show-amt">Show the amount on the card</Label><Switch id="show-amt" checked={showAmount} onCheckedChange={setShowAmount} /></div>
      </div>
    </ResponsiveModal>
  );
}
