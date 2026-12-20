"use client";

import { useEffect, useRef, useState, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  Check,
  ArrowLeft,
  ArrowRight,
  Save,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { routes, withLocale } from "@/constants/routes";
import { cn } from "@/lib/utils";
import { stepProgressOffset } from "@/lib/locale";
import { isVerificationError, extractApiError } from "@/lib/api/api-error";
import { isUserVerified } from "@/services/auth.service";
import { isAccountVerificationBypassed } from "@/lib/auth-verification";
import { useAuthStore } from "@/stores/auth.store";
import {
  getMyProfile,
  getStudentNationalId,
  getSocialInformationFromProfile,
} from "@/services/profile.service";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/query-keys";
import {
  createStudentApplication,
  getApplicationDocumentChecklist,
  submitStudentApplication,
  updateApplicationPreferences,
  updateDocumentPledges,
  getStudentApplicationById,
  updateStudentApplication,
  type StudentApplicationDetail,
} from "@/services/application.service";
import {
  attachDocumentToApplication,
  getDocumentDownloadUrl,
} from "@/services/documents.service";
import {
  useStudentApplicationDetailsQuery,
  useStudentApplicationsQuery,
  useStudentEligibilityQuery,
} from "@/hooks/queries/use-application-queries";
import { useMySecondarySchoolRecordQuery } from "@/hooks/queries/use-student-secondary-school-records";
import { isCertificatePledgeable, isSecondaryRecordUnconfirmed, secondaryRecordOrigin } from "@/services/student-secondary-school-records.service";
import {
  usePublicAdmissionCyclesQuery,
  useDocumentTypesQuery,
  usePublicApplicationTypesQuery,
} from "@/hooks/queries/use-public-catalog-queries";
import {
  getSocialInformation,
  updateSocialInformation,
  type SocialInformation,
  type BirthPlace,
  type FatherStatus,
  type GuardianProfession,
  type GuardianRelationship,
  type GuardianWorkplace,
} from "@/services/social-information.service";

import { isAdmissionCycleOpen } from "@/services/public-catalog.service";
import type { ApplicationWizardState } from "../types/application-form.types";
import { DEFAULT_QUALIFICATION_DATA } from "../constants/qualification.constants";
import { isActiveApplicationError, isPreferencesEligibilityError } from "../utils/preferences-errors";
import { isApplicationSubmitted } from "../utils/submission-outcome";
import { canPledgeDocument, documentTypesFor, missingRequiredDocuments, withPhotoUpload } from "../utils/document-rules";
import { birthDateProblem, isValidNationalId, MAX_AGE_YEARS, MIN_AGE_YEARS, NATIONAL_ID_LENGTH } from "@/lib/personal-data";
import { firstValidationFailure, rejectedFieldMessage } from "../utils/validation-errors";
import { persistWizardStep, MissingAdmissionCycleError } from "../utils/wizard-persistence";
import { SubmittedApplicationNotice } from "./submitted-application-notice";
import {
  findPhotoDocumentId,
  basicDataFromRecord,
  hydrateUploadedDocuments,
  hydrateWizardState,
  recordHasBirthDate,
  recordHasEnglishName,
} from "../utils/wizard-hydration";
import { useWizardSaveStore } from "../stores/wizard-save-status.store";
import { splitEligiblePreferences } from "../utils/eligible-preferences";
import { applicationSteps } from "../data/application.data";
import { getGovernorateId } from "../data/palestine-addresses.data";
import { QualificationDataStep } from "./steps/qualification-data-step";
import { AdmissionTypeStep } from "./steps/admission-type-step";
import { TawjihiDataStep } from "./steps/tawjihi-data-step";
import { BasicDataStep } from "./steps/basic-data-step";
import { GuardianDataStep } from "./steps/guardian-data-step";
import { ContactDataStep } from "./steps/contact-data-step";
import { PreferencesStep } from "./steps/preferences-step";
import { PhotoStep } from "./steps/photo-step";
import { DocumentsStep, SECONDARY_CERTIFICATE_TYPE_NAME } from "./steps/documents-step";
import { SecondaryRecordStage } from "./secondary-record-stage";
import { ReviewStep } from "./steps/review-step";
import { FinalConfirmationStep } from "./steps/final-confirmation-step";

/** The statuses the backend locks the secondary school data in (StudentSecondaryRecordService). */
const SUBMITTED_STATUSES: string[] = ["submitted", "under_review", "forwarded_to_department_head", "accepted"];

export function ApplicationWizard() {
  const messagesT = useTranslations();
  const router = useRouter();
  const searchParams = useSearchParams();
  const locale = useLocale();
  const t = useTranslations("application");
  const user = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();

  const [isUnverified, setIsUnverified] = useState<boolean>(
    () => isUserVerified(user) === false,
  );

  const { data: admissionCycles, isLoading: isLoadingCycles } =
    usePublicAdmissionCyclesQuery();
  const { data: documentTypes } = useDocumentTypesQuery();

  const activeCycles = useMemo(() => {
    if (!admissionCycles || !Array.isArray(admissionCycles)) return [];
    return admissionCycles.filter(isAdmissionCycleOpen);
  }, [admissionCycles]);

  const activeCycle = activeCycles[0];
  const activeCycleId = activeCycle?.id;
  const noOpenCycle = !isLoadingCycles && activeCycles.length === 0;

  const refreshEligibility = async () => {
    if (!activeCycleId) return;
    await queryClient.invalidateQueries({
      queryKey: queryKeys.student.eligibility(activeCycleId),
      refetchType: "all",
    });
  };

  const applicationTypesQuery = usePublicApplicationTypesQuery();
  const activeAppTypeId = applicationTypesQuery.data?.find(
    (type) => type.code === "new_admission",
  )?.id;
  const applicationTypeError = applicationTypesQuery.isError
    ? t("wizard.applicationTypesLoadError")
    : !applicationTypesQuery.isPending && !activeAppTypeId
      ? t("wizard.applicationTypeUnavailable")
      : null;

  const applicationId = searchParams.get("id");
  const { data: existingApplication } = useStudentApplicationDetailsQuery(
    applicationId ?? undefined,
  );
  // The id in the URL wins; a draft created in this session is used until the URL catches up.
  const [createdDraftId, setCreatedDraftId] = useState<string | null>(null);
  const targetId = applicationId ?? createdDraftId;
  const recordQuery = useMySecondarySchoolRecordQuery();
  const secondarySchoolRecord = recordQuery.data;
  // The imported record is mandatory: without it the application cannot go on.
  const recordStatus: "loading" | "found" | "missing" = recordQuery.isPending
    ? "loading"
    : secondarySchoolRecord
      ? "found"
      : "missing";
  // The data was typed by the student and no employee has confirmed it: the programs shown are a preview.
  const secondaryRecordUnconfirmed = isSecondaryRecordUnconfirmed(secondarySchoolRecord);
  // Without an imported record the certificate itself is needed: a pledge is not accepted for it.
  const certificateNeedsUpload = !isCertificatePledgeable(secondarySchoolRecord);
  // The first stage (secondary school data) is shown once per visit; a resumed application whose
  // record is already imported or confirmed goes straight to the steps.
  const [secondaryStageDone, setSecondaryStageDone] = useState(false);
  const showSecondaryStage =
    !secondaryStageDone && !(applicationId && secondarySchoolRecord && !secondaryRecordUnconfirmed);
  const { data: myApplications, isPending: isLoadingApplications } = useStudentApplicationsQuery();
  // A submitted application leaves nothing to type here: a second one is refused in the same cycle,
  // and the server refuses to change unconfirmed secondary school data in any cycle.
  const submittedApplication = myApplications?.find(
    (app) =>
      SUBMITTED_STATUSES.includes(app.status) &&
      (String(app.admissionCycleId) === String(activeCycleId) || secondaryRecordUnconfirmed),
  );
  // Names of the chosen programs, kept from the moment they are picked so the
  // selected list never depends on the currently displayed faculty.
  const [preferenceNames, setPreferenceNames] = useState<Record<string, string>>({});
  const { markSaving, markSaved, markError, reset: resetSaveStatus } = useWizardSaveStore.getState();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  // State updates lag behind a fast second click; the ref blocks it immediately.
  const nextInFlightRef = useRef(false);
  // Read from the record query, which saving the record updates. A profile fetched on mount goes
  // stale for a student who types the record in this visit and would keep submission disabled.
  const hasTawjihiRecord = recordStatus !== "missing";

  const [currentStep, setCurrentStep] = useState(1);
  const [state, setState] = useState<ApplicationWizardState>({
    qualificationData: DEFAULT_QUALIFICATION_DATA,
    admissionType: { admissionType: "bachelor", studentType: "local" },
    tawjihi: {
      lastCertificate: "tawjihi",
      studyProgram: "",
      studyYear: "",
      seatNumber: "",
      totalMarks: "",
      percentage: "",
      nationalId: "",
    },
    basicData: {
      birthPlace: "",
      birthCountry: "Palestine",
      birthDate: "",
      firstNameEn: "",
      fatherNameEn: "",
      grandfatherNameEn: "",
      lastNameEn: "",
    },
    guardian: {
      guardianRelationship: "",
      guardianName: "",
      guardianNationalId: "",
      guardianWorkplace: "",
      fatherStatus: "alive",
      fatherWorks: "yes",
      motherWorks: "no",
      guardianJob: "",
      guardianPhone: "",
    },
    contact: {
      governorate: "",
      city: "",
      neighborhood: "",
      street: "",
      email: "",
      phone: "",
      mobile: "",
    },
    preferences: { preferences: [] },
    photo: { photoUrl: null },
    documents: {
      documents: [],
    },
    confirmation: { confirmData: false, agreeTerms: false },
  });

  const eligibilityCycleId = applicationId
    ? (existingApplication?.admissionCycleId ?? activeCycleId)
    : activeCycleId;
  const { data: eligibility, isError: eligibilityError } = useStudentEligibilityQuery(eligibilityCycleId);

  // Programs the student is not (or no longer) eligible for are derived out of the
  // selection instead of being kept in state, so they are neither shown as selected
  // nor sent with the preferences (the backend would reject them).
  const { kept: effectivePreferences, removed: removedPreferences } = useMemo(
    () =>
      eligibilityError
        ? { kept: state.preferences.preferences, removed: [] }
        : splitEligiblePreferences(state.preferences.preferences, eligibility?.eligible_program_ids),
    [eligibility, eligibilityError, state.preferences.preferences],
  );

  const userIsUnverified = isUnverified || isUserVerified(user) === false;

  // Fill the steps from the saved application and the imported secondary school
  // record (once each), so a reload or ?id= shows what is already on the backend.
  const hydratedApplicationId = useRef<string | null>(null);
  const hydratedRecord = useRef(false);
  useEffect(() => {
    const applicationReady = existingApplication && hydratedApplicationId.current !== String(existingApplication.id);
    const recordReady = secondarySchoolRecord && !hydratedRecord.current;
    if (!applicationReady && !recordReady) return;

    if (applicationReady) hydratedApplicationId.current = String(existingApplication.id);
    if (recordReady) hydratedRecord.current = true;

    const hydrated = hydrateWizardState(state, {
      record: recordReady ? secondarySchoolRecord : null,
      application: applicationReady ? existingApplication : null,
    });
    setState(hydrated.state);
    if (Object.keys(hydrated.preferenceNames).length > 0) {
      setPreferenceNames((curr) => ({ ...hydrated.preferenceNames, ...curr }));
    }
    // `state` is intentionally read once per hydration, not a trigger.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [existingApplication, secondarySchoolRecord]);

  // Applied on every refetch too: the first data for a draft can be an older cached copy.
  const [documentsSource, setDocumentsSource] = useState<typeof existingApplication>(undefined);
  if (existingApplication !== documentsSource) {
    setDocumentsSource(existingApplication);
    setState((current) => hydrateUploadedDocuments(current, existingApplication));
  }

  // The record's date of birth and English name outrank anything else loaded or typed.
  const basicFromRecord = basicDataFromRecord(state.basicData, secondarySchoolRecord);
  if (basicFromRecord !== state.basicData) {
    setState((current) => ({ ...current, basicData: basicDataFromRecord(current.basicData, secondarySchoolRecord) }));
  }

  const catalogTypes = documentTypesFor(Array.isArray(documentTypes) ? documentTypes : [], Boolean(state.tawjihi.nationalId));
  const documentRules = {
    hasNationalId: Boolean(state.tawjihi.nationalId),
    certificateNeedsUpload,
  };
  const effectiveDocuments = withPhotoUpload(state.documents.documents, catalogTypes, state.photo.photoUrl);
  const photoDocumentId = findPhotoDocumentId(existingApplication, documentTypes);
  const restoredPhotoUrl = useRef<string | null>(null);
  useEffect(() => {
    if (photoDocumentId === null) return;
    let cancelled = false;
    getDocumentDownloadUrl(photoDocumentId)
      .then((url) => {
        if (cancelled || !url) return;
        const previous = restoredPhotoUrl.current;
        restoredPhotoUrl.current = url;
        // A photo chosen in this session is kept.
        setState((current) =>
          current.photo.photoUrl && current.photo.photoUrl !== previous
            ? current
            : { ...current, photo: { photoUrl: url } },
        );
      })
      .catch(() => {
        if (!cancelled) toast.error(t("steps.photo.restoreError"));
      });
    return () => {
      cancelled = true;
    };
    // The link is fetched once per photo, so one the student removed stays removed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photoDocumentId]);

  // A reload without ?id= resumes the draft already saved for the open cycle
  // instead of trying to create a second one.
  useEffect(() => {
    if (applicationId || targetId || !activeCycleId || !Array.isArray(myApplications)) return;
    const draft = myApplications.find(
      (app) => app.status === "draft" && String(app.admissionCycleId) === String(activeCycleId),
    );
    if (!draft) return;
    router.replace(`${withLocale(locale, routes.application)}?id=${draft.id}`);
  }, [applicationId, targetId, activeCycleId, myApplications, router, locale]);

  useEffect(() => resetSaveStatus, [resetSaveStatus]);

  useEffect(() => {
    if (userIsUnverified) {
      return;
    }

    async function loadBackendData() {
      try {
        const [profileRes, socialRes] = await Promise.allSettled([
          getMyProfile(),
          getSocialInformation(),
        ]);

        let verificationErrorDetected = false;

        if (
          profileRes.status === "rejected" &&
          isVerificationError(profileRes.reason)
        ) {
          verificationErrorDetected = true;
        }
        if (
          socialRes.status === "rejected" &&
          isVerificationError(socialRes.reason)
        ) {
          verificationErrorDetected = true;
        }

        if (verificationErrorDetected && !isAccountVerificationBypassed()) {
          setIsUnverified(true);
          return;
        }

        let resolvedNationalId = "";
        let embeddedSocial: SocialInformation | null = null;

        if (profileRes.status === "fulfilled" && profileRes.value) {
          const p = profileRes.value;
          resolvedNationalId = getStudentNationalId({ profile: p, user }) || "";
          embeddedSocial = getSocialInformationFromProfile(p);
          const pi = p.personal_information;

          setState((curr) => ({
            ...curr,
            qualificationData: {
              ...curr.qualificationData,
              national_id:
                curr.qualificationData.national_id || resolvedNationalId || "",
              isNationalIdReadOnly: !!resolvedNationalId,
            },
            tawjihi: {
              ...curr.tawjihi,
              nationalId: resolvedNationalId || curr.tawjihi.nationalId,
              firstNameAr: curr.tawjihi.firstNameAr || pi?.first_name_ar || "",
              fatherNameAr:
                curr.tawjihi.fatherNameAr || pi?.father_name_ar || "",
              grandfatherNameAr:
                curr.tawjihi.grandfatherNameAr || pi?.grandfather_name_ar || "",
              familyNameAr:
                curr.tawjihi.familyNameAr || pi?.family_name_ar || "",
              gender: curr.tawjihi.gender || pi?.gender || "male",
              nationality: curr.tawjihi.nationality || pi?.nationality || "ps",
            },
            contact: {
              ...curr.contact,
              email: curr.contact.email || p.email || user?.email || "",
              mobile: curr.contact.mobile || p.phone || user?.phone || "",
            },
            // Apply embedded social info if present as preliminary baseline
            ...(embeddedSocial
              ? {
                  basicData: {
                    ...curr.basicData,
                    birthPlace:
                      curr.basicData.birthPlace ||
                      (embeddedSocial as Record<string, string>).birth_place ||
                      (embeddedSocial as Record<string, string>)
                        .place_of_birth ||
                      "",
                    birthDate:
                      curr.basicData.birthDate ||
                      (embeddedSocial as Record<string, string>).birth_date ||
                      (embeddedSocial as Record<string, string>)
                        .date_of_birth ||
                      "",
                    firstNameEn:
                      curr.basicData.firstNameEn ||
                      embeddedSocial.first_name_en ||
                      "",
                    fatherNameEn:
                      curr.basicData.fatherNameEn ||
                      embeddedSocial.father_name_en ||
                      "",
                    grandfatherNameEn:
                      curr.basicData.grandfatherNameEn ||
                      embeddedSocial.grandfather_name_en ||
                      "",
                    lastNameEn:
                      curr.basicData.lastNameEn ||
                      embeddedSocial.family_name_en ||
                      "",
                  },
                  guardian: {
                    ...curr.guardian,
                    guardianName:
                      curr.guardian.guardianName ||
                      embeddedSocial.guardian_name ||
                      "",
                    guardianNationalId:
                      curr.guardian.guardianNationalId ||
                      embeddedSocial.guardian_national_id ||
                      "",
                    guardianRelationship:
                      curr.guardian.guardianRelationship ||
                      embeddedSocial.guardian_relationship ||
                      "",
                    guardianJob:
                      curr.guardian.guardianJob ||
                      embeddedSocial.guardian_profession ||
                      "",
                    guardianWorkplace:
                      curr.guardian.guardianWorkplace ||
                      embeddedSocial.guardian_workplace ||
                      "",
                    guardianPhone:
                      curr.guardian.guardianPhone ||
                      embeddedSocial.guardian_phone ||
                      "",
                    fatherStatus:
                      (embeddedSocial.father_status as FatherStatus) ||
                      curr.guardian.fatherStatus ||
                      "alive",
                    fatherWorks:
                      curr.guardian.fatherWorks ||
                      (embeddedSocial.father_is_working ? "yes" : "no"),
                    motherWorks:
                      curr.guardian.motherWorks ||
                      (embeddedSocial.mother_is_working ? "yes" : "no"),
                  },
                  contact: {
                    ...curr.contact,
                    email: curr.contact.email || p.email || user?.email || "",
                    mobile: curr.contact.mobile || p.phone || user?.phone || "",
                    governorate: getGovernorateId(
                      curr.contact.governorate || embeddedSocial.governorate,
                    ),
                    city: curr.contact.city || embeddedSocial.city || "",
                    neighborhood:
                      curr.contact.neighborhood ||
                      embeddedSocial.neighborhood ||
                      "",
                    street: curr.contact.street || embeddedSocial.street || "",
                    phone:
                      curr.contact.phone || embeddedSocial.phone_landline || "",
                  },
                }
              : {}),
          }));
        }

        if (socialRes.status === "fulfilled" && socialRes.value) {
          const s = socialRes.value as Record<string, unknown>;
          setState((curr) => ({
            ...curr,
            basicData: {
              ...curr.basicData,
              birthPlace:
                (s.birth_place as string) ||
                (s.place_of_birth as string) ||
                curr.basicData.birthPlace,
              birthDate:
                (s.birth_date as string) ||
                (s.date_of_birth as string) ||
                curr.basicData.birthDate,
              firstNameEn:
                (s.first_name_en as string) || curr.basicData.firstNameEn,
              fatherNameEn:
                (s.father_name_en as string) || curr.basicData.fatherNameEn,
              grandfatherNameEn:
                (s.grandfather_name_en as string) ||
                curr.basicData.grandfatherNameEn,
              lastNameEn:
                (s.family_name_en as string) ||
                (s.last_name_en as string) ||
                curr.basicData.lastNameEn,
            },
            guardian: {
              ...curr.guardian,
              guardianName:
                (s.guardian_name as string) || curr.guardian.guardianName,
              guardianNationalId:
                (s.guardian_national_id as string) ||
                curr.guardian.guardianNationalId,
              guardianRelationship:
                (s.guardian_relationship as string) ||
                curr.guardian.guardianRelationship,
              guardianJob:
                (s.guardian_profession as string) ||
                (s.guardian_job as string) ||
                curr.guardian.guardianJob,
              guardianWorkplace:
                (s.guardian_workplace as string) ||
                curr.guardian.guardianWorkplace,
              guardianPhone:
                (s.guardian_phone as string) || curr.guardian.guardianPhone,
              fatherStatus:
                (s.father_status as FatherStatus) || curr.guardian.fatherStatus,
              fatherWorks:
                typeof s.father_is_working === "boolean"
                  ? s.father_is_working
                    ? "yes"
                    : "no"
                  : curr.guardian.fatherWorks,
              motherWorks:
                typeof s.mother_is_working === "boolean"
                  ? s.mother_is_working
                    ? "yes"
                    : "no"
                  : curr.guardian.motherWorks,
            },
            contact: {
              ...curr.contact,
              governorate: getGovernorateId(
                (s.governorate as string) || curr.contact.governorate,
              ),
              city: (s.city as string) || curr.contact.city,
              neighborhood:
                (s.neighborhood as string) || curr.contact.neighborhood,
              street: (s.street as string) || curr.contact.street,
              phone: (s.phone_landline as string) || curr.contact.phone,
            },
          }));
        }
      } catch {
        // ignore load errors to allow draft form editing
      }
    }
    loadBackendData();
  }, [userIsUnverified, user]);

  const updateSection = <K extends keyof ApplicationWizardState>(
    section: K,
    updatedData: Partial<ApplicationWizardState[K]>,
  ) => {
    setState((curr) => ({
      ...curr,
      [section]: {
        ...curr[section],
        ...updatedData,
      },
    }));
  };

  const validateStep = (step: number): boolean => {
    // Step 1: Qualification Data ("بيانات التوجيهي"). The academic values come from the
    // imported record, so the only checks are the choices and that the record exists.
    if (step === 1) {
      const { qualification_type, desired_study_level } = state.qualificationData;

      if (recordStatus === "missing") {
        toast.error(t("noTawjihiRecordMessage"));
        return false;
      }
      if (recordStatus === "loading") {
        return false;
      }
      if (!qualification_type || !desired_study_level) {
        toast.error(t("wizard.requiredQualificationFields"));
        return false;
      }
    }

    // Step 2: Admission Type
    if (step === 2) {
      if (
        !state.admissionType.admissionType ||
        !state.admissionType.studentType
      ) {
        toast.error(t("wizard.admissionTypeRequired"));
        return false;
      }
    }

    // Step 3: Tawjihi data is the read-only imported record; it is only checked to exist.
    if (step === 3 && recordStatus !== "found") {
      toast.error(t("noTawjihiRecordMessage"));
      return false;
    }

    // Step 9: without an imported record the certificate must be uploaded; a pledge is not enough.
    if (step === 9 && certificateNeedsUpload) {
      const certificateType = (Array.isArray(documentTypes) ? documentTypes : []).find(
        (type) => type.name === SECONDARY_CERTIFICATE_TYPE_NAME,
      );
      const certificate = state.documents.documents.find(
        (document) => String(document.documentTypeId) === String(certificateType?.id),
      );
      if (certificateType && !certificate?.uploaded) {
        toast.error(t("steps.documents.certificateRequiredError"));
        return false;
      }
    }

    // Step 4: Basic Personal Data
    if (step === 4) {
      const {
        birthPlace,
        birthDate,
        firstNameEn,
        fatherNameEn,
        grandfatherNameEn,
        lastNameEn,
      } = state.basicData;
      if (
        !birthPlace ||
        !birthDate ||
        !firstNameEn ||
        !fatherNameEn ||
        !grandfatherNameEn ||
        !lastNameEn
      ) {
        toast.error(t("wizard.requiredFields"));
        return false;
      }
      const problem = birthDateProblem(birthDate);
      if (problem) {
        toast.error(
          t(`wizard.birthDate${problem === "invalid" ? "Invalid" : problem === "tooYoung" ? "TooYoung" : "TooOld"}`, {
            min: MIN_AGE_YEARS,
            max: MAX_AGE_YEARS,
          }),
        );
        return false;
      }
    }

    // Step 5: Guardian Data
    if (step === 5) {
      const {
        guardianRelationship,
        guardianName,
        guardianNationalId,
        guardianJob,
        guardianWorkplace,
        guardianPhone,
      } = state.guardian;
      if (
        !guardianRelationship ||
        !guardianName ||
        !guardianNationalId ||
        !guardianJob ||
        !guardianWorkplace ||
        !guardianPhone
      ) {
        toast.error(t("wizard.requiredFields"));
        return false;
      }
      if (!isValidNationalId(guardianNationalId)) {
        toast.error(t("wizard.guardianIdNineDigits", { length: NATIONAL_ID_LENGTH }));
        return false;
      }
    }

    // Step 6: Contact Data
    if (step === 6) {
      const { governorate, city, neighborhood, email, mobile } = state.contact;
      if (!email || !mobile) {
        toast.error(t("steps.contactData.missingAccountContact"));
        return false;
      }
      if (!governorate || !city || !neighborhood) {
        toast.error(t("wizard.requiredFields"));
        return false;
      }
    }

    // Step 7: Preferences
    if (step === 7) {
      if (effectivePreferences.length === 0) {
        toast.error(t("wizard.preferenceRequired", { count: 1 }));
        return false;
      }
    }

    // Step 8: Photo
    if (step === 8) {
      if (!state.photo.photoUrl) {
        const hasPhotoDocType =
          Array.isArray(documentTypes) &&
          documentTypes.some(
            (dt) =>
              dt.name.toLowerCase().includes("photo") ||
              dt.name.toLowerCase().includes("personal") ||
              dt.name.includes("صورة") ||
              dt.name.includes("شخصية"),
          );
        if (hasPhotoDocType) {
          toast.error(t("wizard.photoRequired"));
          return false;
        }
      }
    }

    // Step 9: Documents
    if (step === 9) {
      if (missingRequiredDocuments(catalogTypes, effectiveDocuments, documentRules).length > 0) {
        toast.error(t("wizard.documentsRequired"));
        return false;
      }
    }

    // Step 11: Final Confirmation
    if (step === 11) {
      if (!hasTawjihiRecord) {
        toast.error(t("noTawjihiRecordMessage"));
        return false;
      }
      if (!state.confirmation.confirmData || !state.confirmation.agreeTerms) {
        toast.error(t("wizard.confirmationRequired"));
        return false;
      }
    }

    return true;
  };

  const totalSteps = applicationSteps.length;
  // The draft is created at the first step, so the application type is needed there.
  const requiresApplicationType =
    (currentStep === 1 && !targetId) || currentStep === totalSteps;
  const applicationTypeBlocked =
    requiresApplicationType &&
    (applicationTypesQuery.isPending || Boolean(applicationTypeError));

  const socialPayloads: Record<4 | 5 | 6, () => Parameters<typeof updateSocialInformation>[0]> = {
    4: () => ({
      birth_place: state.basicData.birthPlace as BirthPlace,
      birth_date: state.basicData.birthDate,
      first_name_en: state.basicData.firstNameEn,
      father_name_en: state.basicData.fatherNameEn,
      grandfather_name_en: state.basicData.grandfatherNameEn,
      family_name_en: state.basicData.lastNameEn,
    }),
    5: () => ({
      guardian_name: state.guardian.guardianName,
      guardian_national_id: state.guardian.guardianNationalId,
      guardian_relationship: state.guardian
        .guardianRelationship as GuardianRelationship,
      guardian_profession: state.guardian.guardianJob as GuardianProfession,
      guardian_workplace: state.guardian
        .guardianWorkplace as GuardianWorkplace,
      guardian_phone: state.guardian.guardianPhone,
      father_status: state.guardian.fatherStatus as FatherStatus,
      father_is_working: state.guardian.fatherWorks === "yes",
      mother_is_working: state.guardian.motherWorks === "yes",
    }),
    6: () => ({
      governorate: state.contact.governorate,
      city: state.contact.city,
      neighborhood: state.contact.neighborhood,
      street: state.contact.street,
      phone_landline: state.contact.phone,
    }),
  };

  // Saves one step on the backend (creating the draft on first use). Steps 1 and 3
  // hold only the imported, read-only Tawjihi record; nothing of it is written.
  const saveStep = (step: number) =>
    persistWizardStep({
      step,
      draftId: targetId,
      admissionCycleId: activeCycleId ?? existingApplication?.admissionCycleId,
      applicationTypeId: activeAppTypeId,
      preferences: effectivePreferences,
      // Only a pledge the backend accepts is saved; one on an optional document is dropped.
      pledges: effectiveDocuments
        .filter((document) => document.pledge && !document.uploaded && catalogTypes.some(
          (type) => String(type.id) === String(document.documentTypeId) && canPledgeDocument(type, documentRules),
        ))
        .map((document) => document.documentTypeId),
      onDraftCreated: (draft) => {
        const id = String(draft.id);
        setCreatedDraftId(id);
        queryClient.setQueryData(queryKeys.student.applicationDetail(id), draft);
        queryClient.setQueryData(
          queryKeys.student.applications,
          (old: StudentApplicationDetail[] | undefined) => {
            const prev = Array.isArray(old) ? old : [];
            if (prev.some((a) => String(a.id) === id)) return prev;
            return [draft as StudentApplicationDetail, ...prev];
          },
        );
        // Keep the draft id in the URL so a reload resumes it.
        router.replace(`${withLocale(locale, routes.application)}?id=${id}`);
        void queryClient.invalidateQueries({ queryKey: queryKeys.student.dashboard });
        void queryClient.invalidateQueries({ queryKey: queryKeys.application.myApplication });
        void queryClient.invalidateQueries({ queryKey: queryKeys.application.status });
      },
      deps: {
        createDraft: createStudentApplication,
        updateApplication: updateStudentApplication,
        updatePreferences: updateApplicationPreferences,
        savePledges: async (id, documentTypeIds) => {
          await updateDocumentPledges(id, documentTypeIds);
          void queryClient.invalidateQueries({ queryKey: queryKeys.student.applicationDetail(id) });
        },
        saveSocialStep: (socialStep) => updateSocialInformation(socialPayloads[socialStep]()),
      },
    });

  const handleNextRef = useRef<() => Promise<void>>(async () => {});

  const saveAndAdvance = async () => {
    if (applicationTypeBlocked) return;
    if (!validateStep(currentStep)) return;

    if (currentStep <= 7 || currentStep === 9) {
      markSaving();
      try {
        await saveStep(currentStep);
        markSaved();
      } catch (error) {
        markError(() => void handleNextRef.current());
        if (error instanceof MissingAdmissionCycleError) {
          toast.error(messagesT("common.applicationWizard.text1"));
          return;
        }
        const apiError = extractApiError(error);
        if (isActiveApplicationError(error)) {
          toast.error(t("wizard.activeApplicationExists"));
          return;
        }
        if (isPreferencesEligibilityError(error)) {
          await refreshEligibility();
          toast.error(t("preferences.eligibilityRejected"));
          return;
        }
        const failure = firstValidationFailure(error);
        if (failure) {
          toast.error(rejectedFieldMessage(failure, messagesT as unknown as Parameters<typeof rejectedFieldMessage>[1]));
          return;
        }
        if (apiError.status === 422) {
          toast.error(
            messagesT("common.applicationWizard.text2"),
          );
          return;
        }
        toast.error(
          apiError.message ||
            (messagesT("common.applicationWizard.text3")),
        );
        return;
      }
    }

    if (currentStep < totalSteps) {
      setCurrentStep((c) => c + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      // Final Submit via Backend API
      setIsSubmitting(true);
      let submittedId: string | null = targetId;
      try {
        // The draft already exists from the first step; this only recovers if it does not.
        const activeId = targetId ?? (await saveStep(currentStep));
        submittedId = activeId;

        // Real checklist gate: verify required documents via backend checklist
        let checklist;
        try {
          checklist = await getApplicationDocumentChecklist(activeId);
        } catch (error) {
          const err = error as { message?: string };
          toast.error(
            err?.message ||
              (messagesT("common.applicationWizard.text5")),
          );
          setIsSubmitting(false);
          return;
        }

        const unsatisfiedRequired = checklist.filter((item) => {
          // A saved pledge stands in for the file, except where the backend refuses one.
          const pledgeCounts = item.isPledged &&
            !(certificateNeedsUpload && item.documentTypeName === SECONDARY_CERTIFICATE_TYPE_NAME);
          return item.isRequired && !item.satisfied && !pledgeCounts;
        });

        if (unsatisfiedRequired.length > 0) {
          const missingNames = unsatisfiedRequired
            .map(
              (i) => i.documentTypeName || i.displayNameAr || i.displayNameEn,
            )
            .join(", ");
          toast.error(
            messagesT("common.applicationWizard.text6", { value0: missingNames, value1: missingNames }),
          );
          setIsSubmitting(false);
          return;
        }

        // Attach any uploaded documents before final submit
        for (const doc of state.documents.documents) {
          if (doc.uploaded && doc.uploadedDocumentId) {
            try {
              await attachDocumentToApplication(
                activeId,
                doc.uploadedDocumentId,
              );
            } catch (error) {
              const errMsg = String(
                (error as { message?: string })?.message || "",
              ).toLowerCase();
              const isAlreadyAttached =
                errMsg.includes("already attached") ||
                errMsg.includes("مرفق مسبق") ||
                errMsg.includes("موجود مسبق");

              if (!isAlreadyAttached) {
                toast.error(
                  messagesT("common.applicationWizard.text7"),
                );
                setIsSubmitting(false);
                return;
              }
            }
          }
        }

        await submitStudentApplication(activeId);

        // The submission is saved: confirm it now. The refetches below can each take
        // until the request timeout, so they must not hold back the confirmation.
        toast.success(t("wizard.submissionSuccess"));

        for (const queryKey of [
          queryKeys.student.applications,
          queryKeys.student.dashboard,
          queryKeys.student.applicationDetail(activeId),
          queryKeys.application.myApplication,
          queryKeys.application.status,
          queryKeys.notifications.myNotifications(),
        ]) {
          void queryClient.invalidateQueries({ queryKey });
        }

        router.push(withLocale(locale, routes.applications));
      } catch (error: unknown) {
        // An error after the application was saved (for example a mail provider failing
        // inside the request) must not be shown as a failed submission: ask the backend.
        if (submittedId && (await isApplicationSubmitted(submittedId, getStudentApplicationById))) {
          await Promise.all([
            queryClient.invalidateQueries({ queryKey: queryKeys.student.applications }),
            queryClient.invalidateQueries({ queryKey: queryKeys.student.dashboard }),
            queryClient.invalidateQueries({ queryKey: queryKeys.student.applicationDetail(submittedId) }),
            queryClient.invalidateQueries({ queryKey: queryKeys.application.myApplication }),
            queryClient.invalidateQueries({ queryKey: queryKeys.application.status }),
          ]);
          toast.success(t("wizard.submissionSuccess"));
          router.push(withLocale(locale, routes.applications));
          setIsSubmitting(false);
          return;
        }

        if (isActiveApplicationError(error)) {
          toast.error(t("wizard.activeApplicationExists"));
          setIsSubmitting(false);
          return;
        }

        if (isPreferencesEligibilityError(error)) {
          await refreshEligibility();
          toast.error(t("preferences.eligibilityRejected"));
          setIsSubmitting(false);
          return;
        }

        const err = error as {
          message?: string;
          status?: number;
          data?: { errors?: Record<string, string[]> };
        };
        let errorMessage = err?.message || t("wizard.submissionError");

        if (err?.data?.errors) {
          const formatted = Object.values(err.data.errors).flat().join(" - ");
          if (formatted) errorMessage = formatted;
        }

        const lowerMsg = errorMessage.toLowerCase();
        if (
          lowerMsg.includes("secondary school") ||
          lowerMsg.includes("tawjihi") ||
          lowerMsg.includes("سجل توجيهي")
        ) {
          errorMessage = t("noTawjihiRecordMessage");
        }

        toast.error(errorMessage);
        setIsSubmitting(false);
        return;
      }
      setIsSubmitting(false);
    }
  };

  const handleNext = async () => {
    if (nextInFlightRef.current) return;
    nextInFlightRef.current = true;
    setIsSaving(true);
    try {
      await saveAndAdvance();
    } finally {
      nextInFlightRef.current = false;
      setIsSaving(false);
    }
  };

  useEffect(() => {
    handleNextRef.current = handleNext;
  });

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep((c) => c - 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      router.push(withLocale(locale, routes.dashboard));
    }
  };

  if (userIsUnverified) {
    return (
      <div className="mx-auto max-w-xl py-12 px-4">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center shadow-sm dark:border-amber-900/50 dark:bg-amber-950/30">
          <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/50">
            <AlertCircle className="size-8 text-amber-600 dark:text-amber-400" />
          </div>
          <h2 className="text-xl font-bold text-amber-900 dark:text-amber-200">
            {t("wizard.accountVerificationRequired")}
          </h2>
          <p className="mt-2 text-base text-amber-800 dark:text-amber-300">
            {t("wizard.verifyAccountBeforeApplication")}
          </p>
          <div className="mt-6 flex justify-center">
            <Link
              href={withLocale(locale, routes.verifyOtp)}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-bold text-primary-foreground transition hover:bg-primary/90"
            >
              {t("wizard.goToAccountVerification")}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {noOpenCycle && (
        <div className="flex items-center gap-3 p-4 rounded-xl border border-destructive/40 bg-destructive/5 text-foreground text-sm font-bold shadow-sm">
          <AlertCircle className="size-5 shrink-0 text-destructive" />
          <span>{t("wizard.noOpenCycle")}</span>
        </div>
      )}

      {applicationTypeError && (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm font-bold text-foreground shadow-sm"
        >
          <AlertCircle className="size-5 shrink-0 text-destructive" />
          <span>{applicationTypeError}</span>
          {applicationTypesQuery.isError && (
            <button
              type="button"
              disabled={applicationTypesQuery.isFetching}
              onClick={() => void applicationTypesQuery.refetch()}
              className="shrink-0 underline disabled:opacity-50"
            >
              {t("wizard.retry")}
            </button>
          )}
        </div>
      )}
      {requiresApplicationType && applicationTypesQuery.isPending && (
        <p
          role="status"
          className="text-sm text-muted-foreground"
        >
          {t("wizard.loadingApplicationTypes")}
        </p>
      )}

      {showSecondaryStage && (isLoadingApplications || isLoadingCycles) ? (
        <div role="status" className="flex justify-center p-12">
          <Loader2 className="size-8 animate-spin text-primary" />
        </div>
      ) : showSecondaryStage && submittedApplication ? (
        <SubmittedApplicationNotice id={submittedApplication.id} number={submittedApplication.applicationNo} />
      ) : showSecondaryStage ? (
        <SecondaryRecordStage
          recordStatus={recordStatus}
          record={secondarySchoolRecord}
          accountName={user?.name}
          nationalId={state.tawjihi.nationalId || undefined}
          locked={Boolean(existingApplication && !["draft", "returned_for_revision"].includes(String(existingApplication.status)))}
          onContinue={() => {
            setSecondaryStageDone(true);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />
      ) : (
      <>
      {/* Top Stepper Indicator */}
      <section className="rounded-2xl border border-border bg-card p-5 shadow-[0px_6px_25px_rgba(118,188,33,0.02)]">
        {/* Mobile Info */}
        <div className="flex items-center justify-between md:hidden">
          <span className="text-xs font-bold text-muted-foreground">
            {t("wizard.stepProgress", {
              current: currentStep,
              total: totalSteps,
            })}
          </span>
          <span className="text-sm font-extrabold text-primary">
            {t(`steps.${currentStep}`)}
          </span>
        </div>
        <div className="mt-2 h-1.5 w-full rounded-full bg-muted overflow-hidden md:hidden">
          <div
            className="h-full bg-primary transition-all duration-300"
            style={{ width: `${(currentStep / totalSteps) * 100}%` }}
          />
        </div>

        {/* Desktop Step Circles */}
        <div className="hidden md:flex items-center justify-between gap-2 relative">
          <div className="absolute left-4 right-4 top-4 h-0.5 bg-muted z-0" />
          <div
            className="absolute left-4 top-4 h-0.5 bg-primary transition-all duration-300 z-0"
            style={{
              width: `${((currentStep - 1) / (totalSteps - 1)) * 100}%`,
              ...stepProgressOffset(locale),
            }}
          />

          {Array.from({ length: totalSteps }).map((_, idx) => {
            const stepNum = idx + 1;
            const isCompleted = stepNum < currentStep;
            const isActive = stepNum === currentStep;

            return (
              <button
                key={stepNum}
                type="button"
                disabled={isSaving}
                onClick={() => {
                  // Only allow jumping back to steps already verified or forward to currentStep
                  if (stepNum <= currentStep || isCompleted) {
                    setCurrentStep(stepNum);
                  }
                }}
                className="relative z-10 flex flex-col items-center group cursor-pointer"
              >
                <div
                  className={cn(
                    "flex size-9 items-center justify-center rounded-full border-2 text-xs font-extrabold transition-all duration-200",
                    isCompleted &&
                      "bg-primary border-primary text-primary-foreground",
                    isActive &&
                      "bg-background border-primary text-primary ring-4 ring-primary/10 scale-105",
                    !isCompleted &&
                      !isActive &&
                      "bg-background border-muted text-muted-foreground group-hover:border-muted-foreground",
                  )}
                >
                  {isCompleted ? <Check className="size-4" /> : stepNum}
                </div>
                <span
                  className={cn(
                    "mt-2 text-[10px] font-bold max-w-[75px] text-center leading-normal transition truncate",
                    isActive && "text-primary scale-105",
                    isCompleted && "text-muted-foreground",
                    !isActive && !isCompleted && "text-muted-foreground",
                  )}
                >
                  {t(`steps.${stepNum}`)}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Dynamic Step Component Box */}
      <div className="rounded-3xl border border-border bg-card p-6 md:p-10 shadow-[0px_12px_35px_rgba(118,188,33,0.03)] min-h-[400px]">
        {currentStep === 1 && (
          <QualificationDataStep
            data={state.qualificationData}
            onChange={(u) => updateSection("qualificationData", u)}
            record={secondarySchoolRecord}
            recordStatus={recordStatus}
            nationalId={state.tawjihi.nationalId}
          />
        )}
        {currentStep === 2 && (
          <AdmissionTypeStep
            data={state.admissionType}
            onChange={(u) => updateSection("admissionType", u)}
          />
        )}
        {currentStep === 3 && (
          <TawjihiDataStep data={state.tawjihi} record={secondarySchoolRecord} />
        )}
        {currentStep === 4 && (
          <BasicDataStep
            data={state.basicData}
            onChange={(u) => updateSection("basicData", u)}
            birthDateFromRecord={recordHasBirthDate(secondarySchoolRecord)}
            englishNameFromRecord={recordHasEnglishName(secondarySchoolRecord)}
            recordOrigin={secondaryRecordOrigin(secondarySchoolRecord)}
          />
        )}
        {currentStep === 5 && (
          <GuardianDataStep
            data={state.guardian}
            onChange={(u) => updateSection("guardian", u)}
          />
        )}
        {currentStep === 6 && (
          <ContactDataStep
            data={state.contact}
            onChange={(u) => updateSection("contact", u)}
          />
        )}
        {currentStep === 7 && (
          <PreferencesStep
            selectedIds={effectivePreferences}
            removedCount={removedPreferences.length}
            admissionCycleId={eligibilityCycleId}
            desiredStudyLevel={state.qualificationData.desired_study_level}
            programNames={preferenceNames}
            onChange={(updatedIds, names) => {
              updateSection("preferences", { preferences: updatedIds });
              if (names) setPreferenceNames((curr) => ({ ...curr, ...names }));
            }}
          />
        )}
        {currentStep === 8 && (
          <PhotoStep
            photoUrl={state.photo.photoUrl}
            onChange={(url) => updateSection("photo", { photoUrl: url })}
            applicationId={targetId}
          />
        )}
        {currentStep === 9 && (
          <DocumentsStep
            documents={effectiveDocuments}
            hasNationalId={documentRules.hasNationalId}
            onChange={(docs) => updateSection("documents", { documents: docs })}
            applicationId={targetId}
            certificateMandatory={certificateNeedsUpload}
          />
        )}
        {currentStep === 10 && (
          <ReviewStep
            state={{ ...state, documents: { documents: effectiveDocuments } }}
            branchName={
              (locale === "ar" ? secondarySchoolRecord?.branch?.name_ar : secondarySchoolRecord?.branch?.name_en) ||
              secondarySchoolRecord?.branch?.name ||
              undefined
            }
            recordOrigin={secondaryRecordOrigin(secondarySchoolRecord)}
            onGoToStep={(stepId) => setCurrentStep(stepId)}
          />
        )}
        {currentStep === 11 && (
          <FinalConfirmationStep
            data={state.confirmation}
            onChange={(u) => updateSection("confirmation", u)}
            hasTawjihiRecord={hasTawjihiRecord}
          />
        )}
      </div>

      {/* Nav Buttons Footer */}
      <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-4 border-t border-border pt-6">
        <button
          type="button"
          onClick={handleBack}
          disabled={isSaving}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-border px-6 text-sm font-bold text-foreground hover:bg-muted transition active:scale-95 disabled:opacity-50 w-full sm:w-auto"
        >
          {isSaving ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <ArrowLeft className="size-4 rtl:rotate-180" />
          )}
          {t("wizard.previous")}
        </button>

        <button
          type="button"
          onClick={handleNext}
          disabled={
            isSaving ||
            isSubmitting ||
            applicationTypeBlocked ||
            (currentStep === totalSteps && !hasTawjihiRecord)
          }
          className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-8 text-sm font-extrabold text-primary-foreground shadow-md hover:bg-primary/95 transition hover:shadow-lg active:scale-95 disabled:opacity-50 w-full sm:w-auto"
        >
          {isSubmitting ? (
            <Loader2 className="size-4 animate-spin" />
          ) : isSaving ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              {t("saveStatus.saving")}
            </>
          ) : currentStep === totalSteps ? (
            <>
              <Save className="size-4" />
              {t("wizard.submitApplication")}
            </>
          ) : (
            <>
              {t("wizard.next")}
              <ArrowRight className="size-4 rtl:rotate-180" />
            </>
          )}
        </button>
      </div>
      </>
      )}
    </div>
  );
}
