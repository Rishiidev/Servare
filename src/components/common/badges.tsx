import { Badge } from "@/components/ui/badge";
import { DIRECTION_LABEL, STATUS_LABEL, type DebtView, type Direction } from "@/lib/types";

export function DirectionBadge({ direction }: { direction: Direction }) {
  return <Badge variant={direction === "owe" ? "owe" : "owed"}>{DIRECTION_LABEL[direction]}</Badge>;
}

export function StatusBadge({ view }: { view: Pick<DebtView, "status" | "overdue"> }) {
  if (view.overdue) return <Badge variant="destructive">Overdue</Badge>;
  const variant = view.status === "settled" ? "secondary" : view.status === "written_off" ? "outline" : view.status === "partial" ? "warn" : "secondary";
  return <Badge variant={variant}>{STATUS_LABEL[view.status]}</Badge>;
}
