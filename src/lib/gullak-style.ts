import type { GullakColor } from "./types";

/** Solid accent per gullak colour (used for rings/bars/avatars; text stays foreground for contrast). */
export const GULLAK_HUES: Record<GullakColor, string> = {
  lime: "oklch(0.84 0.2 140)",
  sky: "oklch(0.74 0.13 235)",
  amber: "oklch(0.8 0.15 80)",
  rose: "oklch(0.72 0.17 10)",
  violet: "oklch(0.7 0.16 295)",
  teal: "oklch(0.75 0.12 190)",
};
export const GULLAK_EMOJIS = ["🐷", "🏖️", "🛟", "📱", "🏠", "🚗", "🎓", "💍", "🎁", "🪔", "✈️", "🩺", "💻", "🌱", "🎮", "🛍️"];
export const GULLAK_IDEAS = [
  { name: "Emergency fund", emoji: "🛟", color: "lime" as const },
  { name: "Trip", emoji: "🏖️", color: "sky" as const },
  { name: "New phone", emoji: "📱", color: "violet" as const },
  { name: "Festival", emoji: "🪔", color: "amber" as const },
];
export const soft = (c: GullakColor) => `color-mix(in oklab, ${GULLAK_HUES[c]} 22%, transparent)`;
