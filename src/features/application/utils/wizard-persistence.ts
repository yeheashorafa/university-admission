import type { StudentApplicationDetail } from "@/services/application.service";

/**
 * Backend calls the wizard needs when the student moves to the next step.
 * Injected so the step-to-request mapping can be tested without a network.
 */
export type WizardPersistenceDeps = {
  createDraft: (payload: {
    admission_cycle_id: string | number;
    application_type_id?: string | number;
  }) => Promise<Pick<StudentApplicationDetail, "id">>;
  updateApplication: (
    id: string | number,
    payload: { application_type_id: string | number },
  ) => Promise<unknown>;
  updatePreferences: (id: string | number, programIds: (string | number)[]) => Promise<void>;
  savePledges: (id: string | number, documentTypeIds: (string | number)[]) => Promise<void>;
  /** Saves the social-information fields of the given step (4, 5 or 6). */
  saveSocialStep: (step: 4 | 5 | 6) => Promise<unknown>;
};

export type WizardPersistenceInput = {
  step: number;
  /** Id of the existing draft, or null when none has been created yet. */
  draftId: string | null;
  admissionCycleId?: string | number;
  applicationTypeId?: string | number;
  preferences: (string | number)[];
  /** Document types pledged at the documents step (9). */
  pledges?: (string | number)[];
  deps: WizardPersistenceDeps;
  /** Called as soon as a draft is created so its id is kept even if a later request fails. */
  onDraftCreated?: (draft: Pick<StudentApplicationDetail, "id">) => void;
};

export class MissingAdmissionCycleError extends Error {
  constructor() {
    super("No active admission cycle.");
    this.name = "MissingAdmissionCycleError";
  }
}

/**
 * Saves one wizard step on the backend and returns the id of the draft.
 * The draft is created at the first step; later steps only reuse it. Steps 3, 8, 10
 * and 11 write nothing here: the secondary school record is imported by the
 * administration (read-only for students) and documents are uploaded directly.
 */
export async function persistWizardStep(input: WizardPersistenceInput): Promise<string> {
  const { step, deps } = input;
  let draftId = input.draftId;

  if (!draftId) {
    if (input.admissionCycleId === undefined || input.admissionCycleId === null || input.admissionCycleId === "") {
      throw new MissingAdmissionCycleError();
    }
    const draft = await deps.createDraft({
      admission_cycle_id: input.admissionCycleId,
      ...(input.applicationTypeId !== undefined ? { application_type_id: input.applicationTypeId } : {}),
    });
    draftId = String(draft.id);
    input.onDraftCreated?.(draft);
  }

  if (step === 2 && input.applicationTypeId !== undefined) {
    await deps.updateApplication(draftId, { application_type_id: input.applicationTypeId });
  } else if (step === 4 || step === 5 || step === 6) {
    await deps.saveSocialStep(step);
  } else if (step === 7 && input.preferences.length > 0) {
    await deps.updatePreferences(draftId, input.preferences);
  } else if (step === 9) {
    // Sent even when empty, so that withdrawing the last pledge is saved too.
    await deps.savePledges(draftId, input.pledges ?? []);
  }

  return draftId;
}
