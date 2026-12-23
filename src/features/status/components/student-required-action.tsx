"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  AlertTriangle,
  CheckCircle2,
  FileWarning,
  XCircle,
} from "lucide-react";
import { routes, withLocale } from "@/constants/routes";
import { isRejectedStatus } from "../utils/student-status-workflow";
import { ActionCard } from "./action-card";
import { ReturnReason } from "@/components/common/return-reason";

type StudentRequiredActionProps = {
  application: {
    currentStatus?: string;
    status?: string;
    rejectionNote?: string;
    id: string;
    decisionReason?: string;
  };
  locale: string;
};

export function StudentRequiredAction({
  application,
  locale,
}: StudentRequiredActionProps) {
  const t = useTranslations("studentStatusWorkflow");
  const currentStatus = application.status || application.currentStatus || "submitted";

  if (isRejectedStatus(currentStatus)) {
    return (
      <ActionCard
        icon={XCircle}
        title={t("rejectedTitle")}
        description={application.rejectionNote ?? t("rejectedDescription")}
        variant="danger"
      />
    );
  }

  if (currentStatus === "returned_for_revision") {
    return (
      <section className="rounded-[28px] border border-amber-200 bg-amber-50/50 p-6 shadow-sm dark:border-amber-500/30 dark:bg-amber-500/10">
        <div className="mb-4 flex size-12 items-center justify-center rounded-[18px] bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
          <FileWarning className="size-6" />
        </div>

        <h2 className="text-xl font-bold text-amber-900 dark:text-amber-200">
          {t("returnedTitle")}
        </h2>

        <p className="mt-2 text-sm leading-6 text-amber-800 dark:text-amber-300">
          {t("returnedDescription")}
        </p>

        <div className="mt-4 empty:hidden">
          <ReturnReason reason={application.decisionReason} />
        </div>

        <Link
          href={`${withLocale(locale, routes.application)}?id=${application.id}`}
          className="mt-5 inline-flex h-11 w-full items-center justify-center rounded-[16px] bg-amber-600 text-sm font-bold text-white transition hover:bg-amber-700"
        >
          {t("editApplication")}
        </Link>
      </section>
    );
  }

  if (currentStatus === "accepted") {
    return (
      <section className="rounded-[28px] border border-emerald-200 bg-emerald-50/50 p-6 shadow-sm dark:border-emerald-500/30 dark:bg-emerald-500/10">
        <div className="mb-4 flex size-12 items-center justify-center rounded-[18px] bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
          <CheckCircle2 className="size-6" />
        </div>

        <h2 className="text-xl font-bold text-emerald-900 dark:text-emerald-200">
          {t("acceptedTitle")}
        </h2>

        <p className="mt-2 text-sm leading-6 text-emerald-800 dark:text-emerald-300">
          {t("acceptedDescription")}
        </p>

        <Link
          href={withLocale(locale, routes.documents)}
          className="mt-5 inline-flex h-11 w-full items-center justify-center rounded-[16px] bg-emerald-600 text-sm font-bold text-white transition hover:bg-emerald-700"
        >
          {t("manageDocuments")}
        </Link>
      </section>
    );
  }

  return (
    <ActionCard
      icon={AlertTriangle}
      title={t("noActionTitle")}
      description={t("noActionDescription")}
      variant="info"
    />
  );
}