import type { Direction } from "./types";

export interface QuickEntry { direction?: Direction; name?: string; amount?: string; description?: string }

const STOP = new Set(["i", "me", "my", "to", "from", "a", "an", "the", "of", "rs", "inr", "rupees", "rupee", "and", "owes", "owe", "owed", "lent", "gave", "give", "borrowed", "took", "taken", "got", "paid", "pay", "sent", "loaned", "loan", "lend", "received", "money", "cash", "some", "today", "yesterday", "that", "he", "she", "they", "him", "her"]);

/** Local, rule-based parser for lines like "Gave Rahul 500 for lunch" or "I owe Priya 1.5k for rent". No AI, no network. */
export function parseQuickEntry(input: string): QuickEntry {
  const text = input.trim().replace(/\s+/g, " ");
  if (!text) return {};
  const out: QuickEntry = {};

  const m = /(?:₹|rs\.?\s?|inr\s?)?(\d[\d,]*(?:\.\d{1,2})?)\s*(k|thousand|lakh|lac|l)?\b/i.exec(text);
  let rest = text;
  if (m) {
    const base = parseFloat(m[1].replace(/,/g, ""));
    const mult = m[2] ? (/^k|thousand/i.test(m[2]) ? 1000 : 100000) : 1;
    const v = Math.round(base * mult * 100) / 100;
    if (v > 0) out.amount = String(v);
    rest = (text.slice(0, m.index) + " " + text.slice(m.index + m[0].length)).replace(/\s+/g, " ").trim();
  }

  if (/\b(gave|lent|loaned|sent)\s+me\b|\bi\s+(borrowed|owe|took)\b|\bborrowed\b|\bowed? to\b|\btook\b.*\bfrom\b|\bgot\b.*\bfrom\b|\bi owe\b/i.test(text)) out.direction = "owe";
  else if (/\bowes?\s+me\b|\b(gave|lent|loaned|lend|sent|paid for)\b/i.test(text)) out.direction = "owed";
  else if (/\bfrom\b/i.test(text)) out.direction = "owe";

  const parts = rest.split(/\b(?:for|because|as|towards|toward)\b/i);
  const head = parts[0];
  const desc = parts.slice(1).join(" ").trim().replace(/^the\s+/i, "");
  if (desc) out.description = desc.charAt(0).toUpperCase() + desc.slice(1);

  const words = head.replace(/[₹,.:;!?]/g, " ").split(" ").filter(Boolean).filter((w) => !STOP.has(w.toLowerCase()));
  if (words.length) out.name = words.slice(0, 3).map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ");
  return out;
}
