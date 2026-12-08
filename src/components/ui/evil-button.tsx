"use client";
/**
 * Tactile "deck" button adapted from Evil Buttons' 3D button (Apache-2.0, via 21st.dev)
 * https://21st.dev/@radiumcoders/components/evilbuttons-3d-button
 * Re-themed with Servare's brand colours; adds haptics, tones and a block layout.
 */
import * as React from "react";
import { motion, type HTMLMotionProps } from "motion/react";
import { cn } from "@/lib/utils";
import { haptic } from "@/lib/feedback";

type Tone = "brand" | "ink" | "plain" | "danger";
type Props = Omit<HTMLMotionProps<"button">, "children"> & { children?: React.ReactNode; tone?: Tone; block?: boolean; size?: "md" | "lg" | "sm" };

const press = { type: "spring", stiffness: 620, damping: 32, mass: 0.5 } as const;

const TONES: Record<Tone, { deck: string; face: string }> = {
  // lime face on a deep-green deck (the logo's colours)
  brand: { deck: "bg-brand-ink dark:bg-black/60", face: "bg-brand text-brand-ink shadow-[inset_0_0_0_1px_rgb(0_0_0/0.14),inset_0_2px_0_rgba(255,255,255,0.55),inset_0_-2px_0_rgba(0,0,0,0.1)]" },
  ink: { deck: "bg-black/80 dark:bg-white/80", face: "bg-brand-ink text-brand shadow-[inset_0_0_0_1px_rgb(255_255_255/0.12),inset_0_2px_0_rgba(255,255,255,0.2),inset_0_-2px_0_rgba(0,0,0,0.25)] dark:bg-card dark:text-foreground" },
  plain: { deck: "bg-foreground/80", face: "bg-card text-foreground shadow-[inset_0_0_0_1px_var(--border),inset_0_2px_0_rgba(255,255,255,0.5),inset_0_-2px_0_rgba(0,0,0,0.05)]" },
  danger: { deck: "bg-[oklch(0.35_0.12_25)]", face: "bg-destructive-solid text-white shadow-[inset_0_0_0_1px_rgb(0_0_0/0.15),inset_0_2px_0_rgba(255,255,255,0.3)]" },
};

export function EvilButton({ className, children, tone = "brand", block, size = "md", onClick, ...props }: Props) {
  const t = TONES[tone];
  return (
    <motion.button
      initial="rest" whileHover="hover" whileTap="tap"
      onClick={(e) => { haptic(10); onClick?.(e); }}
      className={cn(
        "group relative isolate inline-flex cursor-pointer rounded-full pb-1.5 outline-none select-none",
        "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "disabled:pointer-events-none disabled:opacity-50",
        block && "w-full", className,
      )}
      {...props}
    >
      <motion.span aria-hidden variants={{ rest: { y: 0 }, hover: { y: 1 }, tap: { y: -1 } }} transition={press}
        className={cn("absolute inset-x-0 top-1.5 bottom-0 -z-10 rounded-full shadow-[0_10px_18px_rgba(0,0,0,0.16)]", t.deck)} />
      <motion.span variants={{ rest: { y: 0 }, hover: { y: -2 }, tap: { y: 6 } }} transition={press}
        className={cn("relative z-10 inline-flex w-full items-center justify-center gap-2 overflow-hidden rounded-full font-semibold backface-hidden will-change-transform [&_svg]:size-4 [&_svg]:shrink-0",
          size === "lg" ? "px-8 py-3.5 text-base" : size === "sm" ? "px-4 py-2 text-sm" : "px-6 py-3 text-[15px]", t.face)}>
        <motion.span aria-hidden variants={{ rest: { opacity: 0, scaleX: 0.25 }, hover: { opacity: 0.3, scaleX: 0.45 }, tap: { opacity: 1, scaleX: 1 } }} transition={press}
          className="pointer-events-none absolute inset-y-1 left-1/2 w-10 -translate-x-1/2 rounded-full bg-black/10 blur-sm" />
        <motion.span aria-hidden variants={{ rest: { opacity: 0, x: "-100%" }, hover: { opacity: 0.75, x: "-35%" }, tap: { opacity: 0.9, x: "82%" } }} transition={press}
          className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-linear-to-r from-transparent via-white/70 to-transparent" />
        <motion.span variants={{ rest: { y: 0 }, hover: { y: -1 }, tap: { y: 1 } }} transition={press} className="relative z-10 inline-flex items-center gap-2">{children}</motion.span>
      </motion.span>
    </motion.button>
  );
}
