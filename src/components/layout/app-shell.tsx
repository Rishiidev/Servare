"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, Home, Receipt, Settings, Users, WalletCards } from "lucide-react";
import { cn } from "@/lib/utils";
import { APP_NAME } from "@/lib/constants";

const NAV = [
  { href: "/", label: "Home", icon: Home },
  { href: "/records", label: "Records", icon: Receipt },
  { href: "/activity", label: "Activity", icon: Activity },
  { href: "/people", label: "People", icon: Users },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "/";
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  return (
    <div className="min-h-dvh md:pl-64">
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r bg-card/60 p-4 md:flex">
        <div className="flex items-center gap-2.5 px-2 pt-2 pb-6">
          <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground"><WalletCards className="size-5" /></span>
          <span className="text-sm leading-tight font-semibold">{APP_NAME}</span>
        </div>
        <nav aria-label="Primary" className="grid grid-cols-1 gap-1">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} aria-current={isActive(href) ? "page" : undefined}
              className={cn("flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition", isActive(href) ? "bg-accent text-foreground" : "text-muted-foreground hover:bg-accent/60 hover:text-foreground")}>
              <Icon className="size-[18px]" />{label}
            </Link>
          ))}
        </nav>
        <p className="mt-auto px-2 text-xs text-muted-foreground">Local-first · data never leaves this device</p>
      </aside>

      <main className="mx-auto w-full max-w-2xl px-4 pt-safe pb-[calc(6rem+env(safe-area-inset-bottom))] md:max-w-3xl md:px-8 md:pb-16">{children}</main>

      <nav aria-label="Primary" className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/85 backdrop-blur-xl md:hidden">
        <ul className="mx-auto grid max-w-2xl grid-cols-5 pb-safe">
          {NAV.map(({ href, label, icon: Icon }) => {
            const on = isActive(href);
            return (
              <li key={href}>
                <Link href={href} aria-current={on ? "page" : undefined} className={cn("flex h-[3.4rem] flex-col items-center justify-center gap-0.5 text-[10.5px] font-medium transition active:scale-95", on ? "text-foreground" : "text-muted-foreground")}>
                  <Icon className={cn("size-[22px] transition", on && "stroke-[2.4]")} />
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
