"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { Activity, Home, PiggyBank, Receipt, Settings, Users } from "lucide-react";
import { LogoTile } from "@/components/common/logo";
import { useAppMode } from "@/lib/mode";
import { cn } from "@/lib/utils";
import { APP_NAME, APP_TAGLINE } from "@/lib/constants";

const ITEMS = {
  home: { href: "/", label: "Home", icon: Home },
  savings: { href: "/savings", label: "Savings", icon: PiggyBank },
  records: { href: "/records", label: "Records", icon: Receipt },
  activity: { href: "/activity", label: "Activity", icon: Activity },
  people: { href: "/people", label: "People", icon: Users },
  settings: { href: "/settings", label: "Settings", icon: Settings },
} as const;

/** Tabs follow the chosen app mode. Activity stays reachable from Home/Records when there's no room for it. */
const NAV_BY_MODE = {
  debt: [ITEMS.home, ITEMS.records, ITEMS.activity, ITEMS.people, ITEMS.settings],
  both: [ITEMS.home, ITEMS.savings, ITEMS.records, ITEMS.people, ITEMS.settings],
  savings: [ITEMS.home, ITEMS.savings, ITEMS.settings],
} as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "/";
  const mode = useAppMode();
  const NAV = NAV_BY_MODE[mode ?? "both"];
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  return (
    <div className="min-h-dvh md:pl-64">
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r bg-card/60 p-4 md:flex">
        <div className="flex items-center gap-2.5 px-2 pt-2 pb-6">
          <LogoTile />
          <span className="leading-tight"><span className="block text-base font-semibold tracking-tight">{APP_NAME}</span><span className="block text-xs text-muted-foreground">{APP_TAGLINE}</span></span>
        </div>
        <nav aria-label="Primary" className="grid grid-cols-1 gap-1">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link prefetch={false} key={href} href={href} aria-current={isActive(href) ? "page" : undefined}
              className={cn("flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition", isActive(href) ? "bg-accent text-foreground" : "text-muted-foreground hover:bg-accent/60 hover:text-foreground")}>
              <Icon className="size-[18px]" />{label}
            </Link>
          ))}
        </nav>
        <p className="mt-auto px-2 text-xs text-muted-foreground">Local-first · data never leaves this device</p>
      </aside>

      <main className="mx-auto w-full max-w-2xl px-4 pt-safe pb-[calc(6rem+env(safe-area-inset-bottom))] md:max-w-3xl md:px-8 md:pb-16">{children}</main>

      <nav aria-label="Primary" className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/85 backdrop-blur-xl md:hidden">
        <ul className="mx-auto grid max-w-2xl pb-safe" style={{ gridTemplateColumns: `repeat(${NAV.length}, minmax(0, 1fr))` }}>
          {NAV.map(({ href, label, icon: Icon }) => {
            const on = isActive(href);
            return (
              <li key={href}>
                <Link prefetch={false} href={href} aria-current={on ? "page" : undefined} className={cn("flex h-[3.4rem] flex-col items-center justify-center gap-0.5 text-[10.5px] font-medium transition active:scale-95", on ? "text-foreground" : "text-muted-foreground")}>
                  <span className="relative grid h-7 w-12 place-items-center">
                    {on && <motion.span layoutId="tab-pill" transition={{ type: "spring", stiffness: 500, damping: 34 }} className="absolute inset-0 rounded-full bg-brand/70 dark:bg-brand/20" />}
                    <Icon className={cn("relative size-[22px] transition", on && "stroke-[2.4]")} />
                  </span>
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
