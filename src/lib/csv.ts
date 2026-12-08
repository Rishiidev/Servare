import { compareTxnDesc } from "./ledger";
import { paiseToFixed } from "./money";
import { DIRECTION_LABEL, TXN_LABEL, type DebtView } from "./types";

/** RFC-4180 quoting + neutralises spreadsheet formula injection (=, +, -, @ at cell start). */
function cell(v: string | number | undefined): string {
  let s = v === undefined ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s) && typeof v === "string") s = "'" + s;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function buildTransactionsCsv(views: DebtView[]): string {
  const header = ["Date", "Recorded at", "Entry ID", "Person", "Mobile", "Record direction", "Category", "Description", "Entry type", "Effect", "Amount (INR)", "Notes", "Record ID", "Person ID"];
  const rows: string[] = [header.join(",")];
  const all = views.flatMap((v) => v.txns.map((t) => ({ v, t })));
  all.sort((a, b) => compareTxnDesc(a.t, b.t));
  for (const { v, t } of all) {
    rows.push(
      [
        t.date, new Date(t.createdAt).toISOString(), t.id, v.person?.name ?? "", v.person?.mobile ?? "", DIRECTION_LABEL[v.direction], v.category, v.description,
        TXN_LABEL[t.type], t.type === "adjustment" ? t.effect ?? "" : "", paiseToFixed(t.amount), t.notes ?? "", v.id, v.personId,
      ].map(cell).join(","),
    );
  }
  return rows.join("\r\n");
}
