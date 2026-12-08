import { cn } from "@/lib/utils";
import { formatINR } from "@/lib/money";

/** INR amount with tabular figures. `sign` shows an explicit +/− prefix. */
export function Amount({ paise, sign, className }: { paise: number; sign?: "+" | "−"; className?: string }) {
  return (
    <span className={cn("tabular whitespace-nowrap", className)}>
      {sign}
      {formatINR(Math.abs(paise) === paise ? paise : Math.abs(paise))}
    </span>
  );
}
