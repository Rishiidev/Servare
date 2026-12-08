"use client";
import { useEffect } from "react";
import { useUI } from "@/hooks/use-ui";
import { IS_DEMO } from "@/lib/demo-mode";

/** Links from the website open the right form pre-filled:  ?newGullak=1&name=Trip&target=25000&days=120  or  ?add=owe&amount=500&name=Rahul */
export function DeepLinks() {
  const { openGullakForm, openAdd } = useUI();
  useEffect(() => {
    if (IS_DEMO) return;
    const q = new URLSearchParams(window.location.search);
    let used = false;
    if (q.get("newGullak")) {
      used = true;
      const days = Number(q.get("days"));
      const target = (q.get("target") ?? "").replace(/[^\d.]/g, "");
      openGullakForm(undefined, { name: (q.get("name") ?? "").slice(0, 40), target: target || undefined, days: Number.isFinite(days) && days > 0 && days < 3650 ? Math.round(days) : undefined });
    } else if (q.get("add") === "owe" || q.get("add") === "owed") {
      used = true;
      openAdd({ direction: q.get("add") as "owe" | "owed", amount: (q.get("amount") ?? "").replace(/[^\d.]/g, "") || undefined, name: (q.get("name") ?? "").slice(0, 80) || undefined, description: (q.get("desc") ?? "").slice(0, 200) || undefined });
    }
    if (used) window.history.replaceState(null, "", window.location.pathname);
  }, [openGullakForm, openAdd]);
  return null;
}
