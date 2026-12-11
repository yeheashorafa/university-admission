"use client";

import { useTranslations } from "next-intl";
import { GitCommitHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import { useStudentApplicationsQuery } from "@/hooks/queries/use-application-queries";
import { VerificationRequired, useStudentNeedsVerification } from "@/components/common/verification-required";
import { ListSkeleton } from "@/components/common/loading/list-skeleton";
import { BACKEND_STATUS_MAP } from "@/lib/adapters/status-adapter";

export function AdmissionTimeline() {
  const messagesT = useTranslations();
  const t = useTranslations("dashboard");

  const { data: applications, isPending, isError, error, refetch } = useStudentApplicationsQuery();
  const dataT = useTranslations("common.dataState");
  const needsVerification = useStudentNeedsVerification(error);
  const activeApp = applications?.[0];
  const currentStatus = activeApp?.status || "draft";
  const stepIndex = BACKEND_STATUS_MAP[currentStatus]?.stepIndex ?? 0;

  const timelineSteps = [
    { title: messagesT("dashboard.admissionTimeline.text1"), status: stepIndex >= 1 ? "completed" : stepIndex === 0 ? "active" : "pending" },
    { title: messagesT("dashboard.admissionTimeline.text2"), status: stepIndex >= 2 ? "completed" : stepIndex === 1 ? "active" : "pending" },
    { title: messagesT("dashboard.admissionTimeline.text3"), status: stepIndex >= 3 ? "completed" : stepIndex === 2 ? "active" : "pending" },
    { title: messagesT("dashboard.admissionTimeline.text4"), status: currentStatus === "accepted" ? "completed" : "pending" },
  ];

  return (
    <section className="rounded-xl border border-border bg-card p-6 shadow-[0px_4px_20px_rgba(0,77,64,0.05)]">
      <h2 className="mb-6 flex items-center gap-2 border-b border-border pb-3 text-xl font-bold text-primary">
        <GitCommitHorizontal className="size-6 text-secondary" />
        {t("admissionJourney")}
      </h2>

      {needsVerification ? (
        <VerificationRequired />
      ) : isPending ? (
        <div role="status" aria-busy="true">
          <ListSkeleton items={4} />
        </div>
      ) : isError ? (
        <div role="alert" className="space-y-2 text-center text-sm text-muted-foreground">
          <p>{dataT("errorTitle")}</p>
          <button type="button" onClick={() => void refetch()} className="font-bold text-primary underline">
            {dataT("retry")}
          </button>
        </div>
      ) : (
      <div className="relative ms-3 space-y-7 border-s-2 border-border ps-6">
        {timelineSteps.map((item) => (
          <div key={item.title} className="relative">
            <span
              className={cn(
                "absolute -start-[33px] top-1 size-4 rounded-full border-2 border-card",
                item.status === "completed" && "bg-primary",
                item.status === "active" && "bg-secondary animate-pulse",
                item.status === "pending" && "bg-border"
              )}
            />

            <p
              className={cn(
                "font-bold text-sm",
                item.status === "completed" && "text-primary",
                item.status === "active" && "text-secondary",
                item.status === "pending" && "text-muted-foreground"
              )}
            >
              {item.title}
            </p>
          </div>
        ))}
      </div>
      )}
    </section>
  );
}