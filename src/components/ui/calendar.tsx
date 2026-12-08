"use client";
import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { DayPicker } from "react-day-picker";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

function Calendar({ className, classNames, showOutsideDays = true, ...props }: React.ComponentProps<typeof DayPicker>) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn("p-1", className)}
      classNames={{
        root: "w-fit",
        months: "relative flex flex-col gap-4",
        month: "flex flex-col gap-3",
        nav: "absolute inset-x-0 top-0 flex items-center justify-between",
        button_previous: cn(buttonVariants({ variant: "ghost", size: "icon-sm" }), "size-8 p-0"),
        button_next: cn(buttonVariants({ variant: "ghost", size: "icon-sm" }), "size-8 p-0"),
        month_caption: "flex h-8 items-center justify-center px-9",
        caption_label: "text-sm font-medium",
        dropdowns: "flex items-center gap-1.5 text-sm font-medium",
        dropdown_root: "relative rounded-md border border-input px-1.5 has-[select:focus]:ring-2 has-[select:focus]:ring-ring/40",
        dropdown: "absolute inset-0 cursor-pointer opacity-0",
        months_dropdown: "",
        years_dropdown: "",
        month_grid: "w-full border-collapse",
        weekdays: "flex",
        weekday: "w-10 flex-1 text-[0.75rem] font-normal text-muted-foreground",
        week: "mt-1 flex w-full",
        day: "relative size-10 flex-1 p-0 text-center text-sm",
        day_button: "inline-flex size-10 items-center justify-center rounded-lg text-sm font-normal transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/50 outline-none",
        selected: "[&>button]:bg-primary [&>button]:text-primary-foreground [&>button]:hover:bg-primary",
        today: "[&>button]:border [&>button]:border-ring/60 [&>button]:font-semibold",
        outside: "text-muted-foreground/50",
        disabled: "opacity-40",
        hidden: "invisible",
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation, className: c }) =>
          orientation === "left" ? <ChevronLeft className={cn("size-4", c)} /> : <ChevronRight className={cn("size-4", c)} />,
      }}
      {...props}
    />
  );
}
export { Calendar };
