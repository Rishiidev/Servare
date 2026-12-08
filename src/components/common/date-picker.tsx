"use client";
import { useState } from "react";
import { CalendarDays, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatDate, fromISODate, toISODate } from "@/lib/dates";
import { cn } from "@/lib/utils";

interface Props {
  value: string; // yyyy-MM-dd or ""
  onChange: (v: string) => void;
  placeholder?: string;
  clearable?: boolean;
  invalid?: boolean;
  id?: string;
  min?: string;
}

export function DatePicker({ value, onChange, placeholder = "Pick a date", clearable, invalid, id, min }: Props) {
  const [open, setOpen] = useState(false);
  const selected = value ? fromISODate(value) : undefined;
  const minDate = min ? fromISODate(min) : undefined;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <div className="relative">
        <PopoverTrigger asChild>
          <Button id={id} type="button" variant="outline" aria-invalid={invalid} className={cn("w-full justify-start px-3 font-normal aria-invalid:border-destructive", !value && "text-muted-foreground")}>
            <CalendarDays className="size-4 text-muted-foreground" />
            {value ? formatDate(value) : placeholder}
          </Button>
        </PopoverTrigger>
        {clearable && value && (
          <button type="button" aria-label="Clear date" onClick={() => onChange("")} className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full p-1.5 text-muted-foreground hover:bg-accent">
            <X className="size-3.5" />
          </button>
        )}
      </div>
      <PopoverContent className="w-auto p-2" align="start">
        <Calendar
          mode="single"
          selected={selected}
          defaultMonth={selected ?? minDate}
          disabled={minDate ? { before: minDate } : undefined}
          onSelect={(d) => {
            if (d) { onChange(toISODate(d)); setOpen(false); }
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
