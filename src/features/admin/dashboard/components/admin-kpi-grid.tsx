"use client";

import { useTranslations } from "next-intl";

import { useMemo } from "react";
import { useAdminReportsQuery } from "@/hooks/queries/use-admin-reports-queries";
import { AdminKpiCard } from "./admin-kpi-card";
import type { AdminKpiCard as KpiCardType } from "../data/admin-dashboard.data";

export function AdminKpiGrid() {
  const messagesT = useTranslations();
  const { data: reports, isLoading } = useAdminReportsQuery();

  const cards: KpiCardType[] = useMemo(() => {
    if (isLoading) {
      return [
        { id: "total", label: messagesT("admin.totalApplications"), value: "..." },
        { id: "review", label: messagesT("dashboard.underReview"), value: "...", variant: "warning" },
        { id: "missing", label: messagesT("admin.dashboard.adminKpiGrid.text1"), value: "..." },
        { id: "accepted", label: messagesT("admin.dashboard.adminKpiGrid.text2"), value: "...", variant: "success" },
        { id: "rejected", label: messagesT("reports.cards.rejected.label"), value: "...", variant: "danger" },
        { id: "cancelled", label: messagesT("admin.kpi.cancelled"), value: "..." },
      ];
    }

    const isReportsFailed = !reports || reports.byStatus === null;
    const byStatus = reports?.byStatus;

    if (isReportsFailed) {
      const unavailable = messagesT("profile.unavailable");
      return [
        { id: "total", label: messagesT("admin.totalApplications"), value: unavailable },
        { id: "review", label: messagesT("dashboard.underReview"), value: unavailable, variant: "warning" },
        { id: "missing", label: messagesT("admin.dashboard.adminKpiGrid.text1"), value: unavailable },
        { id: "accepted", label: messagesT("admin.dashboard.adminKpiGrid.text2"), value: unavailable, variant: "success" },
        { id: "rejected", label: messagesT("reports.cards.rejected.label"), value: unavailable, variant: "danger" },
        { id: "cancelled", label: messagesT("admin.kpi.cancelled"), value: unavailable },
      ];
    }

    const list = Array.isArray(byStatus) ? byStatus : [];
    const totalCount = list.reduce((acc, curr) => acc + curr.count, 0);

    const getCountFor = (statuses: string[]) =>
      list
        .filter((item) => statuses.includes(item.label.toLowerCase()))
        .reduce((sum, item) => sum + item.count, 0);

    const reviewCount = getCountFor([
      "under_review",
      "submitted",
      "forwarded_to_department_head",
      "ai_failed",
      "employee_review",
      "head_review",
    ]);

    const returnedCount = getCountFor([
      "returned_to_employee",
      "returned_for_revision",
    ]);

    const acceptedCount = getCountFor([
      "accepted",
      "approved",
      "head_approved",
      "completed",
    ]);

    const rejectedCount = getCountFor([
      "rejected",
      "ai_rejected",
      "employee_rejected",
      "head_rejected",
    ]);

    const cancelledCount = getCountFor([
      "cancelled",
    ]);

    return [
      {
        id: "total",
        label: messagesT("admin.totalApplications"),
        value: String(totalCount),
      },
      {
        id: "review",
        label: messagesT("dashboard.underReview"),
        value: String(reviewCount),
        variant: "warning",
      },
      {
        id: "missing",
        label: messagesT("admin.dashboard.adminKpiGrid.text1"),
        value: String(returnedCount),
      },
      {
        id: "accepted",
        label: messagesT("admin.dashboard.adminKpiGrid.text2"),
        value: String(acceptedCount),
        variant: "success",
      },
      {
        id: "rejected",
        label: messagesT("reports.cards.rejected.label"),
        value: String(rejectedCount),
        variant: "danger",
      },
      {
        id: "cancelled",
        label: messagesT("admin.kpi.cancelled"),
        value: String(cancelledCount),
      },
    ];
  }, [reports, isLoading, messagesT]);

  return (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
      {cards.map((card) => (
        <AdminKpiCard key={card.id} card={card} />
      ))}
    </section>
  );
}