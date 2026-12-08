"use client";
import { useState } from "react";
import { Check } from "lucide-react";
import { EvilButton } from "@/components/ui/evil-button";
import { LogoMark } from "@/components/common/logo";
import { MODE_INFO, setAppMode, useAppMode } from "@/lib/mode";
import { loadDemoData } from "@/lib/db/demo";
import { IS_DEMO } from "@/lib/demo-mode";
import { APP_NAME, APP_TAGLINE } from "@/lib/constants";
import { haptic } from "@/lib/feedback";
import { cn } from "@/lib/utils";
import type { AppMode } from "@/lib/types";

const ORDER: AppMode[] = ["both", "savings", "debt"];

/** Radio cards used by the welcome screen and Settings. */
export function ModeCards({ value, onChange, className }: { value: AppMode | null; onChange: (m: AppMode) => void; className?: string }) {
  return (
    <div role="radiogroup" aria-label="What do you want to track?" className={cn("grid grid-cols-1 gap-2.5", className)}>
      {ORDER.map((m) => {
        const on = value === m;
        return (
          <button key={m} type="button" role="radio" aria-checked={on} onClick={() => { haptic(8); onChange(m); }}
            className={cn("flex items-center gap-3.5 rounded-2xl border bg-card p-4 text-left transition active:scale-[0.98]", on ? "border-foreground shadow-md ring-1 ring-foreground" : "hover:border-ring/50")}>
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-secondary text-2xl">{MODE_INFO[m].emoji}</span>
            <span className="min-w-0 flex-1"><span className="block font-semibold">{MODE_INFO[m].title}</span><span className="block text-sm text-muted-foreground">{MODE_INFO[m].blurb}</span></span>
            <span className={cn("grid size-6 shrink-0 place-items-center rounded-full border transition", on ? "border-transparent bg-foreground text-background" : "border-muted-foreground/30")}>{on && <Check className="size-3.5" />}</span>
          </button>
        );
      })}
    </div>
  );
}

/** First-run welcome: asks what to track. Shown until a choice is saved (can be changed later in Settings). */
export function Welcome() {
  const mode = useAppMode();
  const [pick, setPick] = useState<AppMode>("both");
  if (mode !== null || IS_DEMO) return null; // undefined (hydrating) or already chosen
  return (
    <div role="dialog" aria-modal="true" aria-label={`Welcome to ${APP_NAME}`} className="fixed inset-0 z-[100] overflow-y-auto bg-background pt-safe">
      <div className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
        <div className="-mx-5 mb-6 grid place-items-center rounded-b-[2.5rem] bg-brand px-5 pt-12 pb-10 text-brand-ink">
          <LogoMark className="size-20" />
          <h1 className="mt-4 text-3xl font-semibold tracking-tight">{APP_NAME}</h1>
          <p className="mt-1 text-sm opacity-80">{APP_TAGLINE}</p>
        </div>
        <h2 className="text-xl font-semibold tracking-tight">What do you want to track?</h2>
        <p className="mt-1 mb-4 text-sm text-muted-foreground">You can change this any time in Settings. Nothing is ever deleted when you switch.</p>
        <ModeCards value={pick} onChange={setPick} />
        <div className="mt-auto pt-6">
          <EvilButton block size="lg" onClick={() => setAppMode(pick)}>Continue</EvilButton>
          <button type="button" className="mt-3 w-full rounded-lg py-2 text-center text-sm font-medium underline underline-offset-4" onClick={async () => { await loadDemoData(); setAppMode(pick); }}>Explore with sample data first</button>
          <p className="mt-1 text-center text-xs text-muted-foreground">Private by design: everything stays on this device.</p>
        </div>
      </div>
    </div>
  );
}
