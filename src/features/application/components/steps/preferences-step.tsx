"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState, useMemo } from "react";
import { useMySecondarySchoolRecordQuery } from "@/hooks/queries/use-student-secondary-school-records";
import { useStudentEligibilityQuery } from "@/hooks/queries/use-application-queries";
import { ArrowUp, ArrowDown, Trash2, Plus, School, Loader2, AlertTriangle } from "lucide-react";
import {
  useFacultyProgramsQuery,
  usePublicFacultiesQuery,
} from "@/hooks/queries/use-public-catalog-queries";
import {
  mapFacultyToViewModel,
  mapProgramToViewModel,
  type FacultyViewModel,
  type ProgramViewModel,
} from "@/features/programs/types";

import { DESIRED_STUDY_LEVELS } from "../../constants/qualification.constants";

type PreferencesStepProps = {
  selectedIds: (string | number)[];
  /** `names` carries the name of a program added by this change, so it can be shown after the faculty list changes. */
  onChange: (updatedIds: (string | number)[], names?: Record<string, string>) => void;
  /** Names of the already chosen programs, by program id. */
  programNames?: Record<string, string>;
  desiredStudyLevel?: string;
  admissionCycleId?: string | number;
  /** Selected programs dropped because the student is no longer eligible for them. */
  removedCount?: number;
  /** A faculty to open with, for example the one of an already chosen program. Without it none is chosen. */
  defaultFacultyId?: string;
};

export function PreferencesStep({
  selectedIds,
  onChange,
  desiredStudyLevel,
  admissionCycleId,
  removedCount = 0,
  programNames = {},
  defaultFacultyId = "",
}: PreferencesStepProps) {
  const locale = useLocale();
  const t = useTranslations("application");
  const [selectedFacultyId, setSelectedFacultyId] = useState<string>(defaultFacultyId);

  const { data: publicFaculties, isLoading: isLoadingFaculties } = usePublicFacultiesQuery();

  const facultiesList: FacultyViewModel[] = useMemo(() => {
    const safePublicFaculties = Array.isArray(publicFaculties) ? publicFaculties : [];
    return safePublicFaculties.map((f) => mapFacultyToViewModel(f, locale));
  }, [publicFaculties, locale]);

  // No faculty is chosen for the student: nothing is selected until they pick one.
  const activeFacultyId = selectedFacultyId;

  const { data: facultyProgramsData, isLoading: isLoadingPrograms } =
    useFacultyProgramsQuery(activeFacultyId);

  const { data: secondarySchoolRecord, isSuccess: hasSchoolRecordResponse } = useMySecondarySchoolRecordQuery();
  const { data: eligibility, isError: eligibilityError } = useStudentEligibilityQuery(admissionCycleId);

  const availablePrograms: ProgramViewModel[] = useMemo(() => {
    const safePrograms = Array.isArray(facultyProgramsData)
      ? facultyProgramsData
      : [];
    return safePrograms.map((p) => mapProgramToViewModel(p, locale));
  }, [facultyProgramsData, locale]);

  const normalizedSelectedIds = useMemo(() => {
    const safeSelectedIds = Array.isArray(selectedIds) ? selectedIds : [];
    return safeSelectedIds.map((id) => String(id));
  }, [selectedIds]);

  const safeSelectedIds = Array.isArray(selectedIds) ? selectedIds : [];

  const handleAdd = (programId: string) => {
    if (normalizedSelectedIds.includes(String(programId))) return;
    if (normalizedSelectedIds.length >= 3) return;
    const name = availablePrograms.find((p) => String(p.id) === String(programId))?.name;
    onChange([...safeSelectedIds, programId], name ? { [String(programId)]: name } : undefined);
  };

  const handleRemove = (programId: string | number) => {
    onChange(safeSelectedIds.filter((id) => String(id) !== String(programId)));
  };

  const handleMove = (index: number, direction: "up" | "down") => {
    const targetIdx = direction === "up" ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= safeSelectedIds.length) return;

    const copy = [...safeSelectedIds];
    const temp = copy[index];
    copy[index] = copy[targetIdx];
    copy[targetIdx] = temp;
    onChange(copy);
  };

  const safeFacultiesList = Array.isArray(facultiesList) ? facultiesList : [];
  const eligibleProgramIds = Array.isArray(eligibility?.eligible_program_ids)
    ? eligibility.eligible_program_ids
    : [];
  const eligibleIds = new Set(eligibleProgramIds.map(String));
  const safeAvailablePrograms = availablePrograms.filter((program) => eligibleIds.has(program.id));
  // While the record is typed by the student and unconfirmed, the programs are a preview: the
  // ones the data does not open are listed too, closed, so the student sees both sides.
  const isProvisional = eligibility?.provisional === true;
  const rejectedPrograms = isProvisional ? availablePrograms.filter((program) => !eligibleIds.has(program.id)) : [];
  const missingAverage = hasSchoolRecordResponse && secondarySchoolRecord?.average == null;

  const desiredLevelLabel = useMemo(() => {
    if (!desiredStudyLevel) return null;
    const match = DESIRED_STUDY_LEVELS.find((l) => l.id === desiredStudyLevel);
    return match ? t(`preferences.degrees.${match.id}`) : desiredStudyLevel;
  }, [desiredStudyLevel, t]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-foreground">
            {t("preferences.title")}
          </h3>
          <p className="text-sm text-muted-foreground mt-1">
            {t("preferences.description")}
          </p>
        </div>

        {desiredLevelLabel && (
          <div className="inline-flex items-center gap-2 rounded-xl bg-primary/10 border border-primary/20 px-3.5 py-2 text-xs font-extrabold text-primary shrink-0 self-start md:self-auto">
            <span className="text-muted-foreground">
              {t("preferences.desiredDegree")}
            </span>
            <span>{desiredLevelLabel}</span>
          </div>
        )}
      </div>

      {isProvisional && (
        <div
          role="status"
          data-testid="provisional-banner"
          className="flex items-start gap-2.5 rounded-xl border border-amber-300/60 bg-amber-50 p-3.5 text-sm font-medium text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-200"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <div className="space-y-0.5">
            <p className="font-bold">{t("preferences.provisionalTitle")}</p>
            <p className="text-xs font-normal">{t("preferences.provisionalBody")}</p>
          </div>
        </div>
      )}

      {removedCount > 0 && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-amber-300/60 bg-amber-50 p-3.5 text-sm font-medium text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-200"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>{t("preferences.removedIneligible", { count: removedCount })}</p>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left Side: Select Faculty and Programs */}
        <div className="space-y-6 lg:col-span-8">
          <div className="space-y-2">
            <label className="text-sm font-bold text-foreground block">
              {t("preferences.selectFaculty")}
            </label>

            {isLoadingFaculties ? (
              <div className="flex items-center justify-center p-6 space-y-2">
                <Loader2 className="size-6 animate-spin text-primary" />
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {safeFacultiesList.map((fac) => {
                  const isSelected = activeFacultyId === fac.id;

                  return (
                    <button
                      key={fac.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setSelectedFacultyId(fac.id)}
                      className={`flex items-center gap-3 p-4 rounded-xl border text-start transition ${
                        isSelected
                          ? "border-primary bg-primary/5 ring-1 ring-primary"
                          : "border-border hover:border-primary/20 hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      }`}
                    >
                      <School className="size-5 text-primary shrink-0" />
                      <span className="text-sm font-bold text-foreground">
                        {fac.name || t("preferences.nameUnavailable")}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {!activeFacultyId && !isLoadingFaculties && (
            <p role="status" className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
              {t("preferences.selectFacultyPrompt")}
            </p>
          )}

          {activeFacultyId && (
            <div className="space-y-3">
              <label className="text-sm font-bold text-foreground block border-b pb-2">
                {t("preferences.availablePrograms")}
              </label>

              {missingAverage && (
                <p role="status" className="text-sm text-muted-foreground">
                  {t("preferences.missingAverageNotice")}
                </p>
              )}

              {eligibility && !eligibilityError && (
                <p role="note" className="rounded-xl bg-muted/50 p-3 text-xs text-muted-foreground">
                  {isProvisional ? t("recordOrigin.eligibleOnlyUnconfirmed") : t("preferences.eligibleOnlyNote")}
                </p>
              )}

              {eligibilityError || !admissionCycleId ? (
                <p role="status" className="text-sm text-muted-foreground">
                  {t("preferences.eligibilityError")}
                </p>
              ) : isLoadingPrograms || !eligibility ? (
                <div className="flex items-center justify-center p-6 space-y-2">
                  <Loader2 className="size-6 animate-spin text-primary" />
                </div>
              ) : safeAvailablePrograms.length === 0 && rejectedPrograms.length === 0 ? (
                <div className="p-6 text-center text-xs text-muted-foreground border border-dashed rounded-xl">
                  {t("preferences.noAvailablePrograms")}
                </div>
              ) : (
                <div className="grid gap-3">
                  {safeAvailablePrograms.map((program) => {
                    const isSelected = normalizedSelectedIds.includes(String(program.id));
                    const isLimitReached = normalizedSelectedIds.length >= 3;
                    const canAdd = !isSelected && !isLimitReached && program.isActive;

                    return (
                      <div
                        key={program.id}
                        className="flex items-center justify-between rounded-xl border border-border bg-card p-4 hover:border-primary/20 transition"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <Plus className="size-5" />
                          </div>
                          <div>
                            <h4 className="font-bold text-sm text-foreground">
                              {program.name || t("preferences.nameUnavailable")}
                            </h4>
                            {program.facultyName && (
                              <span className="text-xs text-muted-foreground block mt-0.5">
                                {program.facultyName}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            disabled={!canAdd}
                            onClick={() => handleAdd(program.id)}
                            className={`inline-flex h-9 items-center justify-center rounded-lg px-3 text-xs font-bold transition ${
                              isSelected
                                ? "bg-muted text-muted-foreground cursor-default"
                                : !program.isActive
                                ? "bg-red-50 text-red-500 border border-red-200 cursor-not-allowed dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/30"
                                : "bg-primary text-primary-foreground hover:bg-primary/95"
                            }`}
                          >
                            {isSelected
                              ? t("preferences.added")
                              : !program.isActive
                              ? t("preferences.notAvailable")
                              : t("preferences.addToPreference")}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  {rejectedPrograms.map((program) => (
                    <div
                      key={program.id}
                      data-testid="rejected-program"
                      className="flex items-center justify-between rounded-xl border border-dashed border-border bg-muted/30 p-4 opacity-80"
                    >
                      <div>
                        <h4 className="font-bold text-sm text-muted-foreground">
                          {program.name || t("preferences.nameUnavailable")}
                        </h4>
                        {program.facultyName && (
                          <span className="text-xs text-muted-foreground block mt-0.5">{program.facultyName}</span>
                        )}
                      </div>
                      <span className="inline-flex h-9 items-center rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-bold text-red-500 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-400">
                        {t("preferences.provisionalRejected")}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Side: Selected Preferences List */}
        <div className="lg:col-span-4">
          <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
            <div>
              <h4 className="font-bold text-foreground">
                {t("selectedPreferences")}
              </h4>
              <p className="text-xs text-muted-foreground mt-1">
                {t("selectedPreferencesDescription")}
              </p>
            </div>

            {safeSelectedIds.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                {t("preferences.emptySelection")}
              </div>
            ) : (
              <div className="space-y-3">
                {safeSelectedIds.map((id, idx) => (
                  <div
                    key={String(id)}
                    className="flex items-center justify-between rounded-xl border border-border bg-background p-3.5 shadow-sm"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                        {idx + 1}
                      </div>
                      <div className="min-w-0">
                        <h5 className="font-bold text-xs text-foreground truncate">
                          {programNames[String(id)] ||
                            availablePrograms.find((p) => String(p.id) === String(id))?.name ||
                            t("preferences.programFallback", { id })}
                        </h5>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMove(idx, "up")}
                        className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground disabled:opacity-30"
                        title={t("moveUp")}
                      >
                        <ArrowUp className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === safeSelectedIds.length - 1}
                        onClick={() => handleMove(idx, "down")}
                        className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground disabled:opacity-30"
                        title={t("moveDown")}
                      >
                        <ArrowDown className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemove(id)}
                        className="p-1 rounded hover:bg-red-50 text-red-500 transition dark:hover:bg-red-500/10 dark:text-red-400"
                        title={t("preferences.remove")}
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
