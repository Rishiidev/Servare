"use client";
import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import type { Direction } from "@/lib/types";

export interface AddOptions { direction?: Direction; personId?: string }
export interface RepayOptions { debtId?: string; direction?: Direction }
export interface UIState {
  add: AddOptions | null;
  edit: string | null; // debt id being edited
  repay: RepayOptions | null;
  recordId: string | null;
  personId: string | null;
  searchOpen: boolean;
  gullakId: string | null; // detail sheet
  gullakForm: { id?: string } | null; // create / edit
  stash: { gullakId?: string; type: "deposit" | "withdrawal" } | null;
  openGullak: (id: string) => void;
  closeGullak: () => void;
  openGullakForm: (id?: string) => void;
  closeGullakForm: () => void;
  openStash: (o?: { gullakId?: string; type?: "deposit" | "withdrawal" }) => void;
  closeStash: () => void;
  openAdd: (o?: AddOptions) => void;
  closeAdd: () => void;
  openEdit: (debtId: string) => void;
  closeEdit: () => void;
  openRepay: (o?: RepayOptions) => void;
  closeRepay: () => void;
  openRecord: (id: string) => void;
  closeRecord: () => void;
  openPerson: (id: string) => void;
  closePerson: () => void;
  setSearchOpen: (v: boolean) => void;
}

const Ctx = createContext<UIState | null>(null);

/** Global overlay state, so any screen can open the same add/repay/detail sheets. */
export function UIProvider({ children }: { children: ReactNode }) {
  const [add, setAdd] = useState<AddOptions | null>(null);
  const [edit, setEdit] = useState<string | null>(null);
  const [repay, setRepay] = useState<RepayOptions | null>(null);
  const [recordId, setRecordId] = useState<string | null>(null);
  const [personId, setPersonId] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [gullakId, setGullakId] = useState<string | null>(null);
  const [gullakForm, setGullakForm] = useState<{ id?: string } | null>(null);
  const [stash, setStash] = useState<UIState["stash"]>(null);

  const value = useMemo<UIState>(
    () => ({
      add, edit, repay, recordId, personId, searchOpen, gullakId, gullakForm, stash,
      openGullak: (id) => { setSearchOpen(false); setGullakId(id); },
      closeGullak: () => setGullakId(null),
      openGullakForm: (id) => setGullakForm({ id }),
      closeGullakForm: () => setGullakForm(null),
      openStash: (o = {}) => setStash({ gullakId: o.gullakId, type: o.type ?? "deposit" }),
      closeStash: () => setStash(null),
      openAdd: (o = {}) => setAdd(o),
      closeAdd: () => setAdd(null),
      openEdit: (id) => setEdit(id),
      closeEdit: () => setEdit(null),
      openRepay: (o = {}) => setRepay(o),
      closeRepay: () => setRepay(null),
      openRecord: (id) => { setSearchOpen(false); setRecordId(id); },
      closeRecord: () => setRecordId(null),
      openPerson: (id) => { setSearchOpen(false); setPersonId(id); },
      closePerson: () => setPersonId(null),
      setSearchOpen,
    }),
    [add, edit, repay, recordId, personId, searchOpen, gullakId, gullakForm, stash],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export function useUI(): UIState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useUI must be inside <UIProvider>");
  return v;
}
