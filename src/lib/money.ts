/** Safe money helpers: everything is integer paise, parsing is string-based (no float maths). */
export const MAX_PAISE = 100_00_00_000 * 100; // ₹100 crore

/** Parse user input like "1,250.5" or "₹500" into integer paise. Returns null when invalid or not positive. */
export function toPaise(input: string | number | null | undefined): number | null {
  if (input === null || input === undefined) return null;
  const s = String(input).replace(/[₹,\s]/g, "");
  const m = /^(\d{1,12})(?:\.(\d{1,2}))?$/.exec(s);
  if (!m) return null;
  const paise = Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0") || "0");
  if (!Number.isSafeInteger(paise) || paise <= 0 || paise > MAX_PAISE) return null;
  return paise;
}

const full = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const whole = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 0, maximumFractionDigits: 0 });

/** Indian grouping: ₹1,00,000 (decimals only when paise are non-zero). */
export function formatINR(paise: number): string {
  const p = Math.round(paise);
  return (p % 100 === 0 ? whole : full).format(p / 100);
}

/** Like formatINR but with an explicit + / − sign. */
export function formatSigned(paise: number): string {
  if (paise === 0) return formatINR(0);
  return (paise > 0 ? "+" : "−") + formatINR(Math.abs(paise));
}

/** Plain number for an input field (no symbol / grouping). */
export function paiseToInput(paise: number): string {
  const r = Math.floor(paise / 100);
  const p = paise % 100;
  return p === 0 ? String(r) : `${r}.${String(p).padStart(2, "0")}`;
}

/** Compact for chart axes: ₹1.5L, ₹2Cr, ₹800 */
export function formatCompact(paise: number): string {
  const r = Math.abs(paise) / 100;
  const sign = paise < 0 ? "−" : "";
  const trim = (n: number) => String(Math.round(n * 10) / 10).replace(/\.0$/, "");
  if (r >= 1e7) return `${sign}₹${trim(r / 1e7)}Cr`;
  if (r >= 1e5) return `${sign}₹${trim(r / 1e5)}L`;
  if (r >= 1e3) return `${sign}₹${trim(r / 1e3)}K`;
  return `${sign}₹${Math.round(r)}`;
}

/** Always two decimals, for CSV: 1999 -> "19.99", 500 -> "5.00" */
export function paiseToFixed(paise: number): string {
  return `${Math.floor(paise / 100)}.${String(paise % 100).padStart(2, "0")}`;
}
