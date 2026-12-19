"use client";

import { useLocale, useTranslations } from "next-intl";
import { GraduationCap, AlertCircle } from "lucide-react";
import { FormSkeleton } from "@/components/common/loading/form-skeleton";
import { useMySecondarySchoolRecordQuery } from "@/hooks/queries/use-student-secondary-school-records";
import { extractApiError, isVerificationError } from "@/lib/api/api-error";
import { ReadOnlyField } from "@/features/application/components/read-only-field";
import Link from "next/link";

export function SecondarySchoolRecordForm() {
  const messagesT = useTranslations();
  const t = useTranslations("profile");
  const locale = useLocale();

  const { data: record, isLoading, isError, error, refetch, isFetching } = useMySecondarySchoolRecordQuery();
  const sourceLabel = messagesT("application.steps.basicData.fromRecord");

  if (isLoading || isFetching) {
    return <FormSkeleton fields={5} />;
  }

  if (isError) {
    const apiError = extractApiError(error);
    const isVerifyError = isVerificationError(error);

    if (isVerifyError) {
      return (
        <section className="rounded-xl border border-border bg-card p-6 shadow-[0px_4px_20px_rgba(0,77,64,0.05)] text-center">
           <AlertCircle className="mx-auto mb-4 h-10 w-10 text-destructive" />
           <p className="mb-4 text-muted-foreground">
             {messagesT("profile.secondarySchoolRecordForm.p1")}
           </p>
           <Link
             href={`/${locale}/verify-otp?reason=verification`}
             className="inline-flex h-10 items-center justify-center rounded-lg bg-primary px-6 text-sm font-bold text-primary-foreground transition hover:bg-primary/90"
           >
             {messagesT("profile.verifyAccount")}
           </Link>
        </section>
      );
    }

    if (apiError.status === 404) {
      return (
        <section className="rounded-xl border border-border bg-card p-6 shadow-[0px_4px_20px_rgba(0,77,64,0.05)]">
           <div className="mb-6 border-b border-border pb-4">
            <h2 className="flex items-center gap-2 text-xl font-bold text-primary">
              <GraduationCap className="size-6 text-secondary" />
              {t("secondarySchoolRecord")}
            </h2>
          </div>
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <GraduationCap className="mb-4 h-12 w-12 text-muted-foreground/30" />
            <p className="text-muted-foreground font-medium">
              {messagesT("profile.secondarySchoolRecordForm.p2")}
            </p>
          </div>
        </section>
      );
    }

    return (
      <section className="rounded-xl border border-border bg-card p-6 shadow-[0px_4px_20px_rgba(0,77,64,0.05)] text-center">
        <AlertCircle className="mx-auto mb-4 h-10 w-10 text-destructive" />
        <p className="mb-4 text-muted-foreground">
          {messagesT("profile.secondarySchoolRecordForm.p3")}
        </p>
        <button
          onClick={() => refetch()}
          className="inline-flex h-10 items-center justify-center rounded-lg bg-primary px-6 text-sm font-bold text-primary-foreground transition hover:bg-primary/90"
        >
          {messagesT("adminAiProviders.retry")}
        </button>
      </section>
    );
  }

  return (
    <section className="rounded-xl border border-border bg-card p-6 shadow-[0px_4px_20px_rgba(0,77,64,0.05)]">
      <div className="mb-6 border-b border-border pb-4">
        <h2 className="flex items-center gap-2 text-xl font-bold text-primary">
          <GraduationCap className="size-6 text-secondary" />
          {t("secondarySchoolRecord")}
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("secondarySchoolRecordDescription")}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <ReadOnlyField label={t("schoolId")} value={record?.student_school_id} sourceLabel={sourceLabel} />
        <ReadOnlyField label={t("graduationYear")} value={record?.graduation_year} sourceLabel={sourceLabel} />
        <ReadOnlyField label={t("average")} value={record?.average != null ? `${Number(record.average)}%` : null} sourceLabel={sourceLabel} />
      </div>
    </section>
  );
}
