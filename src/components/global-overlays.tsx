"use client";
import { RecordFormModal } from "@/components/record-form";
import { RepayModal } from "@/components/repay-dialog";
import { RecordDetail } from "@/components/record-detail";
import { PersonProfile } from "@/components/person-profile";
import { GlobalSearch } from "@/components/global-search";

/** Every sheet/dialog that can be opened from any screen lives here, once. */
export function GlobalOverlays() {
  return (
    <>
      <RecordDetail />
      <PersonProfile />
      <RecordFormModal />
      <RepayModal />
      <GlobalSearch />
    </>
  );
}
