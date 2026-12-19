"use client";

import { isValidPersonName } from "@/lib/personal-data";
import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { AlertTriangle, ArrowRight, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { extractApiError } from "@/lib/api/api-error";
import { useSaveSecondarySchoolRecordMutation } from "@/hooks/queries/use-student-secondary-school-records";
import { usePublicBranchesQuery } from "@/hooks/queries/use-public-catalog-queries";
import {
  isSecondaryRecordUnconfirmed,
  secondaryRecordOrigin,
  type SecondarySchoolRecord,
} from "@/services/student-secondary-school-records.service";
import { ReadOnlyField, PLACEHOLDER_CLASS } from "./read-only-field";
import { formatEnglishFullName } from "../utils/english-name";

const FIRST_GRADUATION_YEAR = 1990;
const INPUT_CLASS =
  "h-11 w-full rounded-xl border border-input bg-card px-3 text-sm outline-none transition focus:border-primary focus:ring-1 focus:ring-primary";

type SecondaryRecordStageProps = {
  /** "loading" until the record request answers; "missing" when no record exists yet. */
  recordStatus: "loading" | "found" | "missing";
  record: SecondarySchoolRecord | null | undefined;
  /** Full name of the account, offered as the starting value of the name field. */
  accountName?: string;
  /** National ID of the account, shown read-only. */
  nationalId?: string;
  /** The application is already with an employee: the data can no longer be changed here. */
  locked?: boolean;
  onContinue: () => void;
};

/**
 * The first stage of the application, before the major is chosen. A student with an imported
 * record only sees it; a student without one types it. What the student types is saved as an
 * unconfirmed record that an employee checks against the certificate.
 */
export function SecondaryRecordStage({
  recordStatus,
  record,
  accountName,
  nationalId,
  locked = false,
  onContinue,
}: SecondaryRecordStageProps) {
  const t = useTranslations("application.secondaryStage");
  const originT = useTranslations("application.recordOrigin");
  const locale = useLocale();

  if (recordStatus === "loading") {
    return (
      <div role="status" className="flex items-center justify-center gap-2 rounded-3xl border border-border bg-card p-10 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        {t("loading")}
      </div>
    );
  }

  const editable = !locked && (recordStatus === "missing" || isSecondaryRecordUnconfirmed(record));

  const origin = secondaryRecordOrigin(record);
  const readOnlyDescription =
    origin === "imported" ? t("descriptionReadOnly") : originT(`stageDescription.${origin}`);

  return (
    <section data-testid="secondary-stage" className="rounded-3xl border border-border bg-card p-6 md:p-10 shadow-sm space-y-8">
      <div>
        <h3 className="text-xl font-bold text-foreground">{t("title")}</h3>
        <p className="text-sm text-muted-foreground mt-1">{editable ? t("descriptionEditable") : readOnlyDescription}</p>
      </div>

      {editable ? (
        <SecondaryRecordForm
          record={record ?? null}
          accountName={accountName}
          nationalId={nationalId}
          locale={locale}
          onSaved={onContinue}
        />
      ) : (
        <>
          {isSecondaryRecordUnconfirmed(record) && (
            <UnconfirmedNotice title={t("unconfirmedTitle")} body={t("lockedBody")} />
          )}
          <SecondaryRecordReadOnly record={record ?? null} nationalId={nationalId} locale={locale} />
          <div className="flex justify-end border-t border-border pt-6">
            <ContinueButton label={t("continue")} onClick={onContinue} />
          </div>
        </>
      )}
    </section>
  );
}

function ContinueButton({ label, onClick, busy }: { label: string; onClick?: () => void; busy?: boolean }) {
  return (
    <button
      type={onClick ? "button" : "submit"}
      onClick={onClick}
      disabled={busy}
      className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-8 text-sm font-extrabold text-primary-foreground shadow-md transition hover:bg-primary/95 active:scale-95 disabled:opacity-50 w-full sm:w-auto"
    >
      {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
      {label}
      {busy ? null : <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />}
    </button>
  );
}

function UnconfirmedNotice({ title, body }: { title: string; body: string }) {
  return (
    <div
      role="note"
      data-testid="unconfirmed-notice"
      className="flex items-start gap-2.5 rounded-xl border border-amber-300/60 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-200"
    >
      <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <div className="space-y-1">
        <p className="font-bold">{title}</p>
        <p className="text-xs leading-5">{body}</p>
      </div>
    </div>
  );
}

function branchName(record: SecondarySchoolRecord | null, locale: string): string | undefined {
  return (
    (locale === "ar" ? record?.branch?.name_ar : record?.branch?.name_en) ||
    record?.branch?.name ||
    undefined
  );
}

/** The record as the ministry file gave it (or as an employee confirmed it): nothing to type. */
function SecondaryRecordReadOnly({
  record,
  nationalId,
  locale,
}: {
  record: SecondarySchoolRecord | null;
  nationalId?: string;
  locale: string;
}) {
  const t = useTranslations("application.secondaryStage");
  const originT = useTranslations("application.recordOrigin");
  const origin = secondaryRecordOrigin(record);
  const source =
    origin === "imported" ? t("sourceImported") : origin === "confirmed" ? t("sourceConfirmed") : originT("source.unconfirmed");
  const average = record?.average != null ? Number(record.average) : null;

  return (
    <div className="grid gap-6 sm:grid-cols-2">
      <ReadOnlyField label={t("graduationYear")} value={record?.graduation_year} sourceLabel={source} />
      <ReadOnlyField label={t("branch")} value={branchName(record, locale)} sourceLabel={source} />
      <ReadOnlyField
        label={t("gender")}
        value={record?.gender ? t(`genders.${record.gender}`) : null}
        sourceLabel={source}
      />
      <ReadOnlyField
        label={t("average")}
        value={average !== null && !Number.isNaN(average) ? `${average}%` : null}
        sourceLabel={source}
        mono
      />
      <ReadOnlyField label={t("seatNumber")} value={record?.student_school_id} sourceLabel={source} mono />
      <ReadOnlyField label={t("nationalId")} value={nationalId} sourceLabel={t("sourceAccount")} mono />
      <ReadOnlyField className="sm:col-span-2" label={t("fullNameAr")} value={record?.full_name_ar} sourceLabel={source} />
      {record?.full_name_en && (
        <ReadOnlyField className="sm:col-span-2" label={t("fullNameEn")} value={record.full_name_en} sourceLabel={source} />
      )}
    </div>
  );
}

function SecondaryRecordForm({
  record,
  accountName,
  nationalId,
  locale,
  onSaved,
}: {
  record: SecondarySchoolRecord | null;
  accountName?: string;
  nationalId?: string;
  locale: string;
  onSaved: () => void;
}) {
  const t = useTranslations("application.secondaryStage");
  const branches = usePublicBranchesQuery();
  const save = useSaveSecondarySchoolRecordMutation();
  const currentYear = new Date().getFullYear();
  const years = useMemo(
    () => Array.from({ length: currentYear - FIRST_GRADUATION_YEAR + 1 }, (_, index) => currentYear - index),
    [currentYear],
  );

  const [year, setYear] = useState(record?.graduation_year ? String(record.graduation_year) : "");
  const [branchId, setBranchId] = useState(record?.branch?.id ? String(record.branch.id) : "");
  const [gender, setGender] = useState<"male" | "female" | "">(record?.gender ?? "");
  const [average, setAverage] = useState(record?.average != null ? String(Number(record.average)) : "");
  const [seat, setSeat] = useState(record?.student_school_id ?? "");
  const [nameAr, setNameAr] = useState(record?.full_name_ar ?? accountName ?? "");
  const [nameEn, setNameEn] = useState(record?.full_name_en ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const next: Record<string, string> = {};
    const averageNumber = Number(average);

    if (!year) next.graduation_year = t("errors.required");
    if (!branchId) next.branch_id = t("errors.required");
    if (!gender) next.gender = t("errors.required");
    if (average.trim() === "" || Number.isNaN(averageNumber) || averageNumber < 0 || averageNumber > 100) {
      next.average = t("errors.average");
    } else if (!/^\d{1,3}(\.\d{1,2})?$/.test(average.trim())) {
      next.average = t("errors.averageDecimals");
    }
    if (nameAr.trim().split(/\s+/).filter(Boolean).length < 2) next.full_name_ar = t("errors.nameAr");
    else if (!isValidPersonName(nameAr)) next.full_name_ar = t("errors.nameLetters");
    if (nameEn.trim() && !isValidPersonName(nameEn)) next.full_name_en = t("errors.nameLetters");

    setErrors(next);
    if (Object.keys(next).length > 0) {
      toast.error(t("errors.checkFields"));
      return;
    }

    try {
      await save.mutateAsync({
        graduation_year: Number(year),
        branch_id: Number(branchId),
        gender: gender as "male" | "female",
        average: averageNumber,
        ...(seat.trim() ? { student_school_id: seat.trim() } : {}),
        full_name_ar: nameAr.trim().replace(/\s+/g, " "),
        ...(nameEn.trim() ? { full_name_en: nameEn.trim().replace(/\s+/g, " ") } : {}),
      });
      onSaved();
    } catch (error) {
      const apiError = extractApiError(error);
      if (apiError.reasonCode === "secondary_record_locked" || apiError.reasonCode === "secondary_record_locked_in_review") {
        toast.error(t("errors.locked"));
        return;
      }
      const backend = apiError.errors ?? {};
      const mapped: Record<string, string> = {};
      for (const field of ["graduation_year", "branch_id", "gender", "average", "full_name_ar", "full_name_en"]) {
        const message = backend[field]?.[0];
        if (message) mapped[field] = message;
      }
      setErrors(mapped);
      toast.error(Object.keys(mapped).length > 0 ? t("errors.checkFields") : apiError.message || t("errors.saveFailed"));
    }
  };

  const fieldError = (field: string) =>
    errors[field] ? <p role="alert" className="mt-1 text-xs font-medium text-destructive">{errors[field]}</p> : null;

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-8">
      <UnconfirmedNotice title={t("unconfirmedTitle")} body={t("unconfirmedBody")} />

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor="stage-year" className="text-sm font-bold text-foreground block">{t("graduationYear")} *</label>
          <select id="stage-year" value={year} onChange={(e) => setYear(e.target.value)} className={INPUT_CLASS}>
            <option value="">{t("choose")}</option>
            {years.map((value) => (
              <option key={value} value={value}>{value}</option>
            ))}
          </select>
          {fieldError("graduation_year")}
        </div>

        <div className="space-y-2">
          <label htmlFor="stage-branch" className="text-sm font-bold text-foreground block">{t("branch")} *</label>
          <select id="stage-branch" value={branchId} onChange={(e) => setBranchId(e.target.value)} className={INPUT_CLASS} disabled={branches.isPending}>
            <option value="">{branches.isPending ? t("loading") : t("choose")}</option>
            {(branches.data ?? []).map((branch) => (
              <option key={branch.id} value={branch.id}>
                {(locale === "ar" ? branch.name_ar : branch.name_en) || branch.name_en || branch.name_ar}
              </option>
            ))}
          </select>
          {branches.isError && <p role="alert" className="mt-1 text-xs font-medium text-destructive">{t("errors.branchesFailed")}</p>}
          {fieldError("branch_id")}
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm font-bold text-foreground">{t("gender")} *</legend>
          <div className="grid grid-cols-2 gap-3" role="radiogroup">
            {(["male", "female"] as const).map((value) => (
              <label
                key={value}
                className={`flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition ${
                  gender === value ? "border-primary bg-primary/10 text-primary" : "border-input text-muted-foreground hover:border-primary/40"
                }`}
              >
                <input type="radio" name="stage-gender" value={value} checked={gender === value} onChange={() => setGender(value)} className="size-4 accent-primary" />
                {t(`genders.${value}`)}
              </label>
            ))}
          </div>
          {fieldError("gender")}
        </fieldset>

        <div className="space-y-2">
          <label htmlFor="stage-average" className="text-sm font-bold text-foreground block">{t("average")} *</label>
          <input
            id="stage-average"
            type="text"
            inputMode="decimal"
            dir="ltr"
            value={average}
            onChange={(e) => setAverage(e.target.value)}
            placeholder={t("averagePlaceholder")}
            className={`${INPUT_CLASS} ${PLACEHOLDER_CLASS}`}
          />
          {fieldError("average")}
        </div>

        <div className="space-y-2">
          <label htmlFor="stage-seat" className="text-sm font-bold text-foreground block">{t("seatNumber")}</label>
          <input id="stage-seat" type="text" dir="ltr" value={seat} onChange={(e) => setSeat(e.target.value)} className={`${INPUT_CLASS} font-mono`} />
        </div>

        <ReadOnlyField label={t("nationalId")} value={nationalId} sourceLabel={t("sourceAccount")} mono />

        <div className="space-y-2 sm:col-span-2">
          <label htmlFor="stage-name-ar" className="text-sm font-bold text-foreground block">{t("fullNameAr")} *</label>
          <input id="stage-name-ar" type="text" dir="rtl" value={nameAr} onChange={(e) => setNameAr(e.target.value)} className={INPUT_CLASS} />
          {fieldError("full_name_ar")}
        </div>

        <div className="space-y-2 sm:col-span-2">
          <label htmlFor="stage-name-en" className="text-sm font-bold text-foreground block">{t("fullNameEn")}</label>
          <input
            id="stage-name-en"
            type="text"
            dir="ltr"
            value={nameEn}
            onChange={(e) => setNameEn(e.target.value)}
            placeholder={t("fullNameEnPlaceholder")}
            className={`${INPUT_CLASS} ${PLACEHOLDER_CLASS}`}
          />
          {nameEn.trim() && (
            <p data-testid="stage-english-preview" dir="ltr" className="text-xs text-muted-foreground">
              {t("englishPreview")} <span className="font-semibold text-foreground">{formatEnglishFullName(nameEn)}</span>
            </p>
          )}
          {fieldError("full_name_en")}
        </div>
      </div>

      <div className="flex justify-end border-t border-border pt-6">
        <ContinueButton label={save.isPending ? t("saving") : t("saveAndContinue")} busy={save.isPending} />
      </div>
    </form>
  );
}
