"use client";
import type { ReactNode } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useUI } from "@/hooks/use-ui";

export function PageHeader({ title, subtitle, actions, search = true }: { title: string; subtitle?: string; actions?: ReactNode; search?: boolean }) {
  const { setSearchOpen } = useUI();
  return (
    <header className="flex items-end justify-between gap-3 pt-6 pb-4 md:pt-10">
      <div className="min-w-0">
        {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
        <h1 className="truncate text-[1.75rem] leading-tight font-semibold tracking-tight">{title}</h1>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        {search && <Button variant="outline" size="icon" aria-label="Search" onClick={() => setSearchOpen(true)}><Search /></Button>}
        {actions}
      </div>
    </header>
  );
}
