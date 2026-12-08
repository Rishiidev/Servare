"use client";
import type { ReactNode } from "react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useIsDesktop } from "@/hooks/use-media";

/** Full-height detail panel: bottom sheet on phones, side panel on desktop. */
export function DetailSheet({ open, onOpenChange, title, description, header, children }: { open: boolean; onOpenChange: (o: boolean) => void; title: string; description: string; header?: ReactNode; children: ReactNode }) {
  const desktop = useIsDesktop();
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side={desktop ? "right" : "bottom"} className="h-[94dvh] md:h-full">
        <SheetHeader className="pb-2">
          <SheetTitle className="sr-only">{title}</SheetTitle>
          <SheetDescription className="sr-only">{description}</SheetDescription>
          {header}
        </SheetHeader>
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">{children}</div>
      </SheetContent>
    </Sheet>
  );
}
