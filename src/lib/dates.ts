import { format, isValid, parseISO } from "date-fns";

export const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function todayISO(): string {
  return format(new Date(), "yyyy-MM-dd");
}
export function toISODate(d: Date): string {
  return format(d, "yyyy-MM-dd");
}
export function fromISODate(s: string): Date | undefined {
  if (!ISO_DATE.test(s)) return undefined;
  const d = parseISO(s);
  return isValid(d) ? d : undefined;
}
export function isValidISODate(s: unknown): s is string {
  return typeof s === "string" && !!fromISODate(s);
}
/** 8 Dec 2026 */
export function formatDate(s: string | undefined): string {
  const d = s ? fromISODate(s) : undefined;
  return d ? format(d, "d MMM yyyy") : "—";
}
export function formatDateLong(s: string): string {
  const d = fromISODate(s);
  return d ? format(d, "EEEE, d MMMM yyyy") : s;
}
export function formatTimestamp(ts: number): string {
  return format(new Date(ts), "d MMM yyyy, h:mm a");
}
