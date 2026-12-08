"use client";
import { useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectSeparator, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useLedger } from "@/hooks/use-ledger";
import { ops } from "@/lib/db/ops";

const NEW = "__new__";

/** Select with all built-in + custom categories and an inline "Add custom category" option. */
export function CategorySelect({ value, onChange, invalid, id }: { value: string; onChange: (v: string) => void; invalid?: boolean; id?: string }) {
  const { categories } = useLedger();
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");

  async function commit() {
    const name = draft.trim();
    if (!name) return;
    const existing = categories.find((c) => c.toLowerCase() === name.toLowerCase());
    try {
      if (!existing) await ops.addCustomCategory(name);
      onChange(existing ?? name);
      setAdding(false);
      setDraft("");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not add category");
    }
  }

  return (
    <div className="grid grid-cols-1 gap-2">
      <Select value={value || undefined} onValueChange={(v) => (v === NEW ? setAdding(true) : onChange(v))}>
        <SelectTrigger id={id} aria-invalid={invalid}>
          <SelectValue placeholder="Choose a category" />
        </SelectTrigger>
        <SelectContent>
          {categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          <SelectSeparator />
          <SelectItem value={NEW}><span className="flex items-center gap-1.5"><Plus className="size-3.5" />Add custom category…</span></SelectItem>
        </SelectContent>
      </Select>
      {adding && (
        <div className="flex gap-2">
          <Input autoFocus value={draft} maxLength={40} placeholder="New category name" onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void commit(); } }} />
          <Button type="button" onClick={() => void commit()}>Add</Button>
        </div>
      )}
    </div>
  );
}
