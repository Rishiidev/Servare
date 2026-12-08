"use client";
import { useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { Lock, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { EvilButton } from "@/components/ui/evil-button";
import { ResponsiveModal } from "@/components/common/responsive-modal";
import { Field } from "@/components/common/field";
import { lockNow } from "@/components/layout/lock-gate";
import { clearPin, hasPin, setPin, validPin, verifyPin } from "@/lib/lock";
import { fxEnabled, setFx } from "@/lib/feedback";

const subs = new Set<() => void>();
const notify = () => subs.forEach((s) => s());
const useHasPin = () => useSyncExternalStore((cb) => { subs.add(cb); return () => { subs.delete(cb); }; }, hasPin, () => false);

export function SecurityCard() {
  const pinOn = useHasPin();
  const [mode, setMode] = useState<null | "set" | "remove">(null);
  const [a, setA] = useState(""); const [b, setB] = useState(""); const [err, setErr] = useState("");
  const [fx, setFxState] = useState(() => fxEnabled());

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    if (mode === "set") {
      if (!validPin(a)) return setErr("Use 4 to 6 digits.");
      if (a !== b) return setErr("The PINs don’t match.");
      await setPin(a); notify(); toast.success("App lock is on"); close();
    } else {
      if (!(await verifyPin(a))) return setErr("That PIN is incorrect.");
      clearPin(); notify(); toast.success("App lock removed"); close();
    }
  }
  const close = () => { setMode(null); setA(""); setB(""); setErr(""); };

  return (
    <>
      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><Lock className="size-4" />App lock</CardTitle><CardDescription>Ask for a PIN when Servare opens or returns from the background. It keeps casual snoopers out; it doesn’t encrypt your data, so back up and use your phone’s own lock too.</CardDescription></CardHeader>
        <CardContent className="grid gap-2">
          {pinOn ? (
            <div className="grid grid-cols-3 gap-2"><Button variant="outline" onClick={lockNow}>Lock now</Button><Button variant="outline" onClick={() => setMode("set")}>Change PIN</Button><Button variant="outline" className="text-destructive hover:text-destructive" onClick={() => setMode("remove")}>Remove</Button></div>
          ) : <Button variant="outline" onClick={() => setMode("set")}><Lock />Set a PIN</Button>}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><Sparkles className="size-4" />Effects</CardTitle></CardHeader>
        <CardContent><div className="flex items-center justify-between gap-4"><Label htmlFor="fx" className="leading-snug">Celebrations, coin drops &amp; haptics<span className="block font-normal text-muted-foreground">Turn off for a quieter app.</span></Label><Switch id="fx" checked={fx} onCheckedChange={(v) => { setFx(v); setFxState(v); }} /></div></CardContent>
      </Card>
      <ResponsiveModal open={mode !== null} onOpenChange={(o) => !o && close()} title={mode === "set" ? (pinOn ? "Change PIN" : "Set a PIN") : "Remove app lock"} description={mode === "set" ? "Choose 4 to 6 digits you’ll remember. There’s no recovery if you forget it." : "Enter your current PIN to turn the lock off."}
        footer={<EvilButton type="submit" form="pin-form" block size="lg">{mode === "set" ? "Save PIN" : "Remove lock"}</EvilButton>}>
        <form id="pin-form" onSubmit={submit} className="grid grid-cols-1 gap-4" noValidate>
          <Field label={mode === "set" ? "New PIN" : "Current PIN"} htmlFor="pin-a" error={mode === "remove" ? err : undefined}><Input id="pin-a" type="password" inputMode="numeric" autoComplete="off" maxLength={6} value={a} onChange={(e) => setA(e.target.value.replace(/\D/g, ""))} className="tabular tracking-[0.4em]" /></Field>
          {mode === "set" && <Field label="Confirm PIN" htmlFor="pin-b" error={err}><Input id="pin-b" type="password" inputMode="numeric" autoComplete="off" maxLength={6} value={b} onChange={(e) => setB(e.target.value.replace(/\D/g, ""))} className="tabular tracking-[0.4em]" /></Field>}
        </form>
      </ResponsiveModal>
    </>
  );
}
