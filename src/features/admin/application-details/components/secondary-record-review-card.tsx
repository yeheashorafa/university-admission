"use client";

import { isValidPersonName } from "@/lib/personal-data";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { AlertTriangle, BadgeCheck, Loader2, Pencil, Undo2 } from "lucide-react";
import Swal from "sweetalert2";
import { useEmployeeWorkflowMutations } from "@/hooks/queries/use-admin-queries";
import { getApiErrorMessage } from "@/lib/api/api-error";
import type { SecondaryRecordEditPayload, SecondaryRecordReturnField } from "@/services/employee.service";
import { formatEnglishFullName } from "@/features/application/utils/english-name";

/** The record as the application detail returns it (`secondary_school_record`). */
export type ReviewedSecondaryRecord = {
  graduation_year?: number | null;
  average?: string | number | null;
  gender?: "male" | "female" | null;
  student_school_id?: string | null;
  full_name_ar?: string | null;
  full_name_en?: string | null;
  date_of_birth?: string | null;
  source?: "imported" | "student_entered";
  verification_status?: "confirmed" | "unconfirmed";
  confirmed_at?: string | null;
  branch?: { name_ar?: string | null; name_en?: string | null; name?: string } | null;
};

/** Reads the record out of the raw application detail, or null when there is none. */
export function readSecondaryRecord(application: unknown): ReviewedSecondaryRecord | null {
  const record = (application as { secondary_school_record?: unknown } | null | undefined)?.secondary_school_record;
  return record && typeof record === "object" ? (record as ReviewedSecondaryRecord) : null;
}

const RETURN_FIELDS: SecondaryRecordReturnField[] = ["graduation_year", "branch", "gender", "average", "certificate_mismatch"];
const INPUT_CLASS =
  "h-11 w-full rounded-[14px] border border-input bg-background px-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15";

type SecondaryRecordReviewCardProps = {
  applicationId: string | number;
  record: ReviewedSecondaryRecord;
  /** The application's own status; the actions exist only while an employee reviews it. */
  applicationStatus: string;
  /** Only the admission employee acts; every other role sees the data and its status. */
  canReview: boolean;
};

export function SecondaryRecordReviewCard({ applicationId, record, applicationStatus, canReview }: SecondaryRecordReviewCardProps) {
  const t = useTranslations("admin.secondaryRecordReview");
  const locale = useLocale();
  const { confirmSecondaryRecordMutation, editSecondaryRecordMutation, returnSecondaryRecordMutation } = useEmployeeWorkflowMutations();
  const [panel, setPanel] = useState<"edit" | "return" | null>(null);

  const unconfirmed = record.verification_status === "unconfirmed";
  const canAct = canReview && unconfirmed && applicationStatus === "under_review";
  const busy = confirmSecondaryRecordMutation.isPending || editSecondaryRecordMutation.isPending || returnSecondaryRecordMutation.isPending;
  const branch = (locale === "ar" ? record.branch?.name_ar : record.branch?.name_en) || record.branch?.name || "—";

  async function handleConfirm() {
    const answer = await Swal.fire({
      title: t("confirmTitle"),
      text: t("confirmText"),
      icon: "question",
      showCancelButton: true,
      confirmButtonText: t("confirm"),
      cancelButtonText: t("cancel"),
    });
    if (!answer.isConfirmed) return;

    try {
      const result = await confirmSecondaryRecordMutation.mutateAsync({ id: applicationId });
      if (result.returned_to_student) {
        const names = result.ineligible_programs
          .map((program) => (locale === "ar" ? program.name_ar || program.name_en : program.name_en || program.name_ar) ?? `#${program.program_id}`)
          .join("، ");
        await Swal.fire({ title: t("confirmedReturnedTitle"), text: t("confirmedReturnedText", { programs: names }), icon: "warning", confirmButtonText: t("ok") });
        return;
      }
      await Swal.fire({ title: t("successTitle"), text: t("confirmedText"), icon: "success", confirmButtonText: t("ok") });
    } catch (error) {
      await Swal.fire({ title: t("errorTitle"), text: getApiErrorMessage(error), icon: "error", confirmButtonText: t("ok") });
    }
  }

  return (
    <section data-testid="secondary-record-review" className="rounded-[28px] border border-border bg-card p-6 shadow-[0px_12px_35px_rgba(118,188,33,0.07)]">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-primary">{t("title")}</h2>
        <span
          data-testid="record-status"
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-extrabold ${
            unconfirmed ? "border-amber-300 bg-amber-100 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/20 dark:text-amber-300" : "border-primary/30 bg-primary/10 text-primary"
          }`}
        >
          {unconfirmed ? <AlertTriangle className="size-3.5" aria-hidden="true" /> : <BadgeCheck className="size-3.5" aria-hidden="true" />}
          {unconfirmed ? t("statusUnconfirmed") : t("statusConfirmed")}
        </span>
      </div>

      <p className="mb-4 text-xs leading-5 text-muted-foreground">
        {record.source === "student_entered" ? t("sourceStudent") : t("sourceImported")}
      </p>

      <dl className="grid gap-3 sm:grid-cols-2">
        <Item label={t("graduationYear")} value={record.graduation_year} />
        <Item label={t("branch")} value={branch} />
        <Item label={t("gender")} value={record.gender ? t(`genders.${record.gender}`) : null} />
        <Item label={t("average")} value={record.average != null ? `${Number(record.average)}%` : null} />
        <Item label={t("seatNumber")} value={record.student_school_id} />
        <Item label={t("dateOfBirth")} value={record.date_of_birth} />
        <Item className="sm:col-span-2" label={t("fullNameAr")} value={record.full_name_ar} />
        <Item className="sm:col-span-2" label={t("fullNameEn")} value={record.full_name_en ? formatEnglishFullName(record.full_name_en) : null} />
      </dl>

      {canAct && (
        <div className="mt-6 space-y-4 border-t border-border pt-5">
          <p className="text-xs leading-5 text-muted-foreground">{t("compareHint")}</p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              data-testid="confirm-record"
              disabled={busy}
              onClick={() => void handleConfirm()}
              className="inline-flex h-11 items-center gap-2 rounded-[14px] bg-primary px-5 text-sm font-bold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-50"
            >
              {confirmSecondaryRecordMutation.isPending ? <Loader2 className="size-4 animate-spin" /> : <BadgeCheck className="size-4" />}
              {t("confirm")}
            </button>
            <button
              type="button"
              data-testid="edit-record"
              disabled={busy}
              onClick={() => setPanel(panel === "edit" ? null : "edit")}
              className="inline-flex h-11 items-center gap-2 rounded-[14px] border border-border px-5 text-sm font-bold text-foreground transition hover:bg-muted disabled:opacity-50"
            >
              <Pencil className="size-4" />
              {t("edit")}
            </button>
            <button
              type="button"
              data-testid="return-record"
              disabled={busy}
              onClick={() => setPanel(panel === "return" ? null : "return")}
              className="inline-flex h-11 items-center gap-2 rounded-[14px] border border-amber-300 px-5 text-sm font-bold text-amber-800 transition hover:bg-amber-50 disabled:opacity-50 dark:border-amber-500/30 dark:text-amber-300 dark:hover:bg-amber-500/10"
            >
              <Undo2 className="size-4" />
              {t("returnToStudent")}
            </button>
          </div>

          {panel === "edit" && (
            <EditPanel
              record={record}
              pending={editSecondaryRecordMutation.isPending}
              onCancel={() => setPanel(null)}
              onSave={async (payload) => {
                try {
                  await editSecondaryRecordMutation.mutateAsync({ id: applicationId, payload });
                  setPanel(null);
                  await Swal.fire({ title: t("successTitle"), text: t("editedText"), icon: "success", confirmButtonText: t("ok") });
                } catch (error) {
                  await Swal.fire({ title: t("errorTitle"), text: getApiErrorMessage(error), icon: "error", confirmButtonText: t("ok") });
                }
              }}
            />
          )}

          {panel === "return" && (
            <ReturnPanel
              pending={returnSecondaryRecordMutation.isPending}
              onCancel={() => setPanel(null)}
              onSend={async (fields, reason) => {
                try {
                  await returnSecondaryRecordMutation.mutateAsync({ id: applicationId, fields, reason });
                  setPanel(null);
                  await Swal.fire({ title: t("successTitle"), text: t("returnedText"), icon: "success", confirmButtonText: t("ok") });
                } catch (error) {
                  await Swal.fire({ title: t("errorTitle"), text: getApiErrorMessage(error), icon: "error", confirmButtonText: t("ok") });
                }
              }}
            />
          )}
        </div>
      )}

      {canReview && unconfirmed && !canAct && (
        <p className="mt-5 border-t border-border pt-4 text-xs text-muted-foreground">{t("actionsUnavailable")}</p>
      )}
    </section>
  );
}

function Item({ label, value, className }: { label: string; value: string | number | null | undefined; className?: string }) {
  return (
    <div className={`rounded-[16px] border border-border bg-background p-3 ${className ?? ""}`}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 break-words text-sm font-bold text-foreground">{value === null || value === undefined || value === "" ? "—" : value}</dd>
    </div>
  );
}

/** Edits only the fields that do not change which programs are open. */
function EditPanel({
  record,
  pending,
  onCancel,
  onSave,
}: {
  record: ReviewedSecondaryRecord;
  pending: boolean;
  onCancel: () => void;
  onSave: (payload: SecondaryRecordEditPayload) => Promise<void>;
}) {
  const t = useTranslations("admin.secondaryRecordReview");
  const [nameAr, setNameAr] = useState(record.full_name_ar ?? "");
  const [nameEn, setNameEn] = useState(record.full_name_en ?? "");
  const [seat, setSeat] = useState(record.student_school_id ?? "");
  const [birthDate, setBirthDate] = useState(record.date_of_birth ?? "");

  const changes: SecondaryRecordEditPayload = {};
  if (nameAr.trim() && nameAr.trim() !== (record.full_name_ar ?? "")) changes.full_name_ar = nameAr.trim();
  if (nameEn.trim() !== (record.full_name_en ?? "")) changes.full_name_en = nameEn.trim() || null;
  if (seat.trim() !== (record.student_school_id ?? "")) changes.student_school_id = seat.trim() || null;
  if (birthDate && birthDate !== (record.date_of_birth ?? "")) changes.date_of_birth = birthDate;
  const hasChanges = Object.keys(changes).length > 0;
  const badName = [changes.full_name_ar, changes.full_name_en].some((name) => name && !isValidPersonName(name));

  return (
    <div data-testid="edit-panel" className="space-y-3 rounded-[18px] border border-border bg-background p-4">
      <p className="text-xs leading-5 text-muted-foreground">{t("editHint")}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-xs font-bold text-foreground sm:col-span-2">
          {t("fullNameAr")}
          <input dir="rtl" value={nameAr} onChange={(e) => setNameAr(e.target.value)} className={INPUT_CLASS} />
        </label>
        <label className="space-y-1 text-xs font-bold text-foreground sm:col-span-2">
          {t("fullNameEn")}
          <input dir="ltr" value={nameEn} onChange={(e) => setNameEn(e.target.value)} className={INPUT_CLASS} />
        </label>
        <label className="space-y-1 text-xs font-bold text-foreground">
          {t("seatNumber")}
          <input dir="ltr" value={seat} onChange={(e) => setSeat(e.target.value)} className={`${INPUT_CLASS} font-mono`} />
        </label>
        <label className="space-y-1 text-xs font-bold text-foreground">
          {t("dateOfBirth")}
          <input type="date" dir="ltr" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} className={INPUT_CLASS} />
        </label>
      </div>
      {badName && <p role="alert" className="text-xs font-medium text-destructive">{t("nameLetters")}</p>}
      <div className="flex justify-end gap-3">
        <button type="button" onClick={onCancel} className="h-10 rounded-[12px] border border-border px-4 text-sm font-bold">
          {t("cancel")}
        </button>
        <button
          type="button"
          disabled={pending || !hasChanges || badName}
          onClick={() => void onSave(changes)}
          className="inline-flex h-10 items-center gap-2 rounded-[12px] bg-primary px-4 text-sm font-bold text-primary-foreground disabled:opacity-50"
        >
          {pending && <Loader2 className="size-4 animate-spin" />}
          {t("saveChanges")}
        </button>
      </div>
    </div>
  );
}

/** Sends the application back for the fields that decide eligibility (they are never edited by the employee). */
function ReturnPanel({
  pending,
  onCancel,
  onSend,
}: {
  pending: boolean;
  onCancel: () => void;
  onSend: (fields: SecondaryRecordReturnField[], reason: string) => Promise<void>;
}) {
  const t = useTranslations("admin.secondaryRecordReview");
  const [fields, setFields] = useState<SecondaryRecordReturnField[]>([]);
  const [reason, setReason] = useState("");
  const toggle = (field: SecondaryRecordReturnField) =>
    setFields((current) => (current.includes(field) ? current.filter((value) => value !== field) : [...current, field]));

  return (
    <div data-testid="return-panel" className="space-y-3 rounded-[18px] border border-amber-300/60 bg-amber-50/40 p-4 dark:border-amber-500/30 dark:bg-amber-500/10">
      <p className="text-xs leading-5 text-muted-foreground">{t("returnHint")}</p>
      <fieldset className="grid gap-2 sm:grid-cols-2">
        <legend className="mb-1 text-xs font-bold text-foreground">{t("wrongFields")}</legend>
        {RETURN_FIELDS.map((field) => (
          <label key={field} className="flex items-center gap-2 text-sm text-foreground">
            <input type="checkbox" checked={fields.includes(field)} onChange={() => toggle(field)} className="size-4 accent-primary" />
            {t(`returnFields.${field}`)}
          </label>
        ))}
      </fieldset>
      <label className="block space-y-1 text-xs font-bold text-foreground">
        {t("reason")}
        <textarea
          value={reason}
          maxLength={1000}
          onChange={(e) => setReason(e.target.value)}
          placeholder={t("reasonPlaceholder")}
          className="min-h-24 w-full rounded-[14px] border border-input bg-background p-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
        />
      </label>
      <div className="flex justify-end gap-3">
        <button type="button" onClick={onCancel} className="h-10 rounded-[12px] border border-border px-4 text-sm font-bold">
          {t("cancel")}
        </button>
        <button
          type="button"
          disabled={pending || fields.length === 0 || !reason.trim()}
          onClick={() => void onSend(fields, reason.trim())}
          className="inline-flex h-10 items-center gap-2 rounded-[12px] bg-amber-600 px-4 text-sm font-bold text-white disabled:opacity-50"
        >
          {pending && <Loader2 className="size-4 animate-spin" />}
          {t("sendBack")}
        </button>
      </div>
    </div>
  );
}
