export type Tone = "friendly" | "formal" | "light";
export const TONE_LABEL: Record<Tone, string> = { friendly: "Friendly", formal: "Formal", light: "Light-hearted" };

export interface NudgeInput { name: string; amount: string; reason?: string; dueDate?: string; overdueDays?: number; partial?: boolean }

const firstName = (n: string) => n.trim().split(/\s+/)[0] || "there";

/** Polite, human reminder text for money someone owes you. Pure so it can be tested. */
export function buildNudge(tone: Tone, o: NudgeInput): string {
  const n = firstName(o.name);
  const why = o.reason ? ` for ${o.reason.replace(/^for\s+/i, "")}` : "";
  const left = o.partial ? "the remaining " : "";
  const late = o.overdueDays && o.overdueDays > 0 ? ` It was due ${o.overdueDays === 1 ? "yesterday" : `${o.overdueDays} days ago`}.` : o.dueDate ? ` It’s due on ${o.dueDate}.` : "";
  switch (tone) {
    case "formal":
      return `Hello ${n}, this is a gentle reminder regarding ${left}${o.amount}${why}.${late} Kindly let me know when you can settle it. Thank you.`;
    case "light":
      return `Hey ${n}! 😄 Small nudge about ${left}${o.amount}${why}.${late} No stress, just whenever you get a moment. Thanks a ton! 🙏`;
    default:
      return `Hi ${n}, hope you’re doing well! Just a gentle reminder about ${left}${o.amount}${why}.${late} Let me know when it works for you. Thanks! 🙂`;
  }
}

/** wa.me deep link. Indian 10-digit numbers get the 91 country code; with no number WhatsApp opens its contact picker. */
export function waLink(mobile: string | undefined, text: string): string {
  let d = (mobile ?? "").replace(/\D/g, "");
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  if (d.length === 10) d = "91" + d;
  const q = `text=${encodeURIComponent(text)}`;
  return d.length >= 11 ? `https://wa.me/${d}?${q}` : `https://wa.me/?${q}`;
}

export const DEFAULT_THANKS = "Thank you for being there when I needed it. It meant more than you know.";
