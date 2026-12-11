import { create } from "zustand";

export type WizardSaveStatus = "idle" | "saving" | "saved" | "error";

type WizardSaveState = {
  status: WizardSaveStatus;
  /** Re-runs the save that failed; set together with the "error" status. */
  retry: (() => void) | null;
  markSaving: () => void;
  markSaved: () => void;
  markError: (retry: () => void) => void;
  reset: () => void;
};

export const useWizardSaveStore = create<WizardSaveState>((set) => ({
  status: "idle",
  retry: null,
  markSaving: () => set({ status: "saving", retry: null }),
  markSaved: () => set({ status: "saved", retry: null }),
  markError: (retry) => set({ status: "error", retry }),
  reset: () => set({ status: "idle", retry: null }),
}));
