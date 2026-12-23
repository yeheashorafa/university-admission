"use client";

import { useMemo } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  Calendar,
  FileText,
  User,
  Loader2,
  IdCard,
  GraduationCap,
  Percent,
} from "lucide-react";
import { useCurrentAuth } from "@/hooks/use-current-auth";
import { formatDateTime } from "@/lib/utils/application-formatters";
import {
  mapBackendApplicationToWorkflowApplication,
  type WorkflowApplication,
} from "../applications/data/applications-workflow.data";
import { ApplicationWorkflowActions } from "../applications/components/application-workflow-actions";
import { ApplicationChangeProgram } from "../applications/components/application-change-program";
import { ApplicationEmployeeActions } from "../applications/components/application-employee-actions";
import { ApplicationAdminActions } from "../applications/components/application-admin-actions";
import { userRoles } from "@/constants/roles";
import { useAdminApplicationDetailsQuery } from "@/hooks/queries/use-admin-queries";
import type { EmployeeApplication } from "@/services/employee.service";
import { ErrorState } from "@/components/common/error-state";
import { ApplicationDocumentsCard, readApplicationDocuments } from "./components/application-documents-card";
import { SecondaryRecordReviewCard, readSecondaryRecord } from "./components/secondary-record-review-card";

type AdminApplicationDetailsPageProps = {
  applicationId: string;
};

export function AdminApplicationDetailsPage({
  applicationId,
}: AdminApplicationDetailsPageProps) {
  const { role, user } = useCurrentAuth();
  const tStates = useTranslations("admin.states");
  const { data: apiApp, isLoading, isError, refetch } = useAdminApplicationDetailsQuery(applicationId);

  const employeeComments =
    role === userRoles.admissionEmployee && apiApp
      ? ((apiApp as EmployeeApplication).comments ?? [])
      : [];

  const secondaryRecord = readSecondaryRecord(apiApp);

  const initialApplication = useMemo(() => {
    if (!apiApp) return null;
    return mapBackendApplicationToWorkflowApplication(apiApp as Record<string, unknown>);
  }, [apiApp]);

  if (isLoading) {
    return (
      <>
        <div className="flex min-h-[400px] flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card p-12 text-center">
          <Loader2 className="size-8 animate-spin text-primary" />
          <p className="text-sm font-bold text-muted-foreground">{tStates("applicationDetails.loading")}</p>
        </div>
      </>
    );
  }

  if (isError || !initialApplication) {
    return (
      <>
        <ErrorState
          title={tStates("applicationDetails.notFoundTitle")}
          description={tStates("applicationDetails.notFoundDescription", { id: applicationId })}
          onRetry={isError ? () => void refetch() : undefined}
        />
      </>
    );
  }

  return (
    <>
      <div className="flex flex-col gap-6">
        <ApplicationDetailsHeader application={initialApplication} />

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_420px]">
          <section className="flex flex-col gap-6">
            <ApplicationSummaryCard application={initialApplication} />
            {secondaryRecord && (
              <SecondaryRecordReviewCard
                key={`${applicationId}-${secondaryRecord.verification_status}`}
                applicationId={applicationId}
                record={secondaryRecord}
                applicationStatus={String((apiApp as { status?: unknown }).status ?? "")}
                canReview={role === userRoles.admissionEmployee}
              />
            )}
            <ApplicationDocumentsCard documents={readApplicationDocuments(apiApp)} />
          </section>

          <aside className="flex flex-col gap-6">

            <ApplicationWorkflowActions
              application={initialApplication}
              role={role}
              currentUser={user}
            />

            {role === userRoles.admissionEmployee && (
              <ApplicationEmployeeActions
                key={applicationId}
                applicationId={applicationId}
                status={initialApplication.currentStatus}
                comments={employeeComments}
              />
            )}

            {role === userRoles.admin && (
              <ApplicationChangeProgram
                applicationId={applicationId}
                status={initialApplication.currentStatus}
              />
            )}

            {role === userRoles.admin && (
              <ApplicationAdminActions
                applicationId={applicationId}
                status={initialApplication.currentStatus}
                assignedReviewerId={initialApplication.assignedReviewerId}
              />
            )}
          </aside>
        </div>
      </div>
    </>
  );
}

export type ApplicationCardProps = {
  application: WorkflowApplication;
};

function ApplicationDetailsHeader({ application }: ApplicationCardProps) {
  const t = useTranslations("admin.applicationWorkflow");
  const tStates = useTranslations("admin.states");
  const isMock = application.id.startsWith("app-") || application.id.startsWith("APP-");

  return (
    <section className="relative overflow-hidden rounded-[28px] border border-border bg-card p-6 shadow-[0px_12px_35px_rgba(118,188,33,0.08)]">
      <div className="pointer-events-none absolute -end-20 -top-20 size-64 rounded-full bg-primary/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -start-20 size-64 rounded-full bg-secondary/10 blur-3xl" />

      <div className="relative z-10 flex flex-col justify-between gap-5 md:flex-row md:items-center">
        <div>
          <div className="mb-2 flex items-center gap-3">
            <p className="text-sm font-bold text-secondary">
              {application.applicationNo}
            </p>
            {isMock && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-0.5 text-xs font-extrabold text-amber-800 border border-amber-300 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/30">
                {tStates("common.demoBadge")}
              </span>
            )}
          </div>

          <h1 className="text-3xl font-bold text-primary">
            {application.studentName}
          </h1>

          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            {application.hasProgram === false
              ? t("noProgramYet")
              : `${application.selectedProgram} · ${application.faculty}`}
          </p>
        </div>

        <div className="rounded-[20px] border border-primary/20 bg-primary/10 px-5 py-4">
          <p className="text-sm text-muted-foreground">{t("currentStatus")}</p>
          <p className="mt-1 font-bold text-primary">
            {t(`statuses.${application.currentStatus}`)}
          </p>
        </div>
      </div>
    </section>
  );
}

export function ApplicationSummaryCard({ application }: ApplicationCardProps) {
  const messagesT = useTranslations();
  const locale = useLocale();

  return (
    <section className="rounded-[28px] border border-border bg-card p-6 shadow-[0px_12px_35px_rgba(118,188,33,0.07)]">
      <h2 className="mb-5 text-xl font-bold text-primary">
        {messagesT("admin.applicationDetails.page.h21")}
      </h2>

      <div className="grid gap-4 md:grid-cols-2">
        <SummaryItem
          icon={User}
          label={messagesT("admin.documentVerification.fields.student-name")}
          value={application.studentName}
        />

        <SummaryItem
          icon={IdCard}
          label={messagesT("auth.nationalId")}
          value={application.nationalId}
        />

        {application.studentSchoolId && application.studentSchoolId !== "—" && (
          <SummaryItem
            icon={GraduationCap}
            label={messagesT("admin.applicationDetails.page.div1")}
            value={application.studentSchoolId}
          />
        )}

        <SummaryItem
          icon={GraduationCap}
          label={messagesT("admin.applicationDetails.page.div2")}
          value={application.hasProgram === false ? messagesT("admin.applicationWorkflow.noProgramYet") : application.selectedProgram}
        />

        <SummaryItem
          icon={FileText}
          label={messagesT("programsDetails.faculty")}
          value={application.hasProgram === false ? "—" : application.faculty}
        />

        <SummaryItem
          icon={Percent}
          label={messagesT("studentStatusWorkflow.average")}
          value={application.average}
        />

        <SummaryItem
          icon={Calendar}
          label={messagesT("admin.applicationDetails.page.div3")}
          value={formatDateTime(application.createdAt, locale)}
        />

        <SummaryItem
          icon={Calendar}
          label={messagesT("admin.applicationDetails.page.div4")}
          value={formatDateTime(application.updatedAt ?? application.createdAt, locale)}
        />

      </div>

      {(application.rejectionNote || application.missingDocumentsNote) && (
        <div
          data-testid="rejection-note-box"
          className="mt-5 rounded-[18px] border border-amber-300/40 bg-amber-500/10 p-4"
        >
          <p className="font-bold text-amber-700 dark:text-amber-300">
            {messagesT("admin.applicationDetails.page.p4")}
          </p>
          <p className="mt-2 text-sm leading-6 text-foreground">
            {application.rejectionNote ?? application.missingDocumentsNote}
          </p>
        </div>
      )}
    </section>
  );
}

type SummaryItemProps = {
  icon: typeof User;
  label: string;
  value: string;
};

function SummaryItem({ icon: Icon, label, value }: SummaryItemProps) {
  return (
    <div className="rounded-[18px] border border-border bg-background p-4">
      <div className="mb-3 flex size-10 items-center justify-center rounded-[14px] bg-primary/10 text-primary">
        <Icon className="size-5" />
      </div>

      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 font-bold text-foreground">{value}</p>
    </div>
  );
}
