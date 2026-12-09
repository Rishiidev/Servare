"use client";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { setAppMode, showsDebt, showsSavings, useAppMode } from "@/lib/mode";
import type { ReactNode } from "react";

/** Renders children only when the chosen app mode includes this area; otherwise offers to turn it on. */
export function ModeGate({ need, children }: { need: "debt" | "savings"; children: ReactNode }) {
  const mode = useAppMode();
  const ok = mode === undefined || mode === null || (need === "debt" ? showsDebt(mode) : showsSavings(mode));
  if (ok) return <>{children}</>;
  return (
    <div className="grid place-items-center gap-3 py-24 text-center">
      <p className="text-4xl">{need === "debt" ? "🤝" : "🐷"}</p>
      <h1 className="text-lg font-semibold">{need === "debt" ? "Debt tracking is turned off" : "Savings is turned off"}</h1>
      <p className="max-w-xs text-sm text-muted-foreground">Your data is still safe. Turn it back on to see it here.</p>
      <div className="flex gap-2"><Button onClick={() => setAppMode("both")}>Turn on (use both)</Button><Button asChild variant="outline"><Link prefetch={false} href="/settings">Settings</Link></Button></div>
    </div>
  );
}
