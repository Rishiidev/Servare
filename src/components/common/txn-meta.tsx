import { ArrowDownLeft, ArrowUpRight, Ban, SlidersHorizontal } from "lucide-react";
import type { Txn } from "@/lib/types";

/** Cash-flow view of a ledger entry: does money come to me (+), leave me (−), or is it non-cash? */
export function cashSign(t: Pick<Txn, "type">): "+" | "−" | null {
  if (t.type === "borrowed" || t.type === "repayment_received") return "+";
  if (t.type === "lent" || t.type === "repayment_made") return "−";
  return null;
}

export function TxnIcon({ type, className }: { type: Txn["type"]; className?: string }) {
  const Icon = type === "borrowed" || type === "repayment_received" ? ArrowDownLeft : type === "lent" || type === "repayment_made" ? ArrowUpRight : type === "adjustment" ? SlidersHorizontal : Ban;
  return <Icon className={className} />;
}
