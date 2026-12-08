"use client";
import { RecordFormModal } from "@/components/record-form";
import { RepayModal } from "@/components/repay-dialog";
import { RecordDetail } from "@/components/record-detail";
import { PersonProfile } from "@/components/person-profile";
import { GlobalSearch } from "@/components/global-search";
import { GullakDetail } from "@/components/savings/gullak-detail";
import { GullakFormModal } from "@/components/savings/gullak-form";
import { StashModal } from "@/components/savings/stash-modal";
import { NudgeModal } from "@/components/nudge-modal";
import { GratitudeModal } from "@/components/gratitude-card";
import { Welcome } from "@/components/layout/mode-picker";

/** Every sheet/dialog that can be opened from any screen lives here, once. */
export function GlobalOverlays() {
  return (
    <>
      <RecordDetail />
      <PersonProfile />
      <RecordFormModal />
      <RepayModal />
      <GlobalSearch />
      <GullakDetail />
      <GullakFormModal />
      <StashModal />
      <NudgeModal />
      <GratitudeModal />
      <Welcome />
    </>
  );
}
