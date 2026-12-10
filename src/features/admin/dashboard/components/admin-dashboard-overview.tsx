"use client";

import { useAdminDashboardQuery } from "@/hooks/queries/use-admin-dashboard-queries";
import { DashboardStatCards } from "./dashboard-stat-cards";
import { FacultyBarsChart } from "./faculty-bars-chart";
import { RecentActivityList } from "./recent-activity-list";
import { StatusDonutChart } from "./status-donut-chart";
import { SubmissionsTrendChart } from "./submissions-trend-chart";

/** Admin dashboard body: one request feeds the cards, the three charts and the activity list. */
export function AdminDashboardOverview() {
  const { data, isLoading, isError, refetch } = useAdminDashboardQuery();
  const retry = () => void refetch();
  const shared = { isLoading, isError, onRetry: retry };

  return (
    <div className="flex flex-col gap-6">
      <DashboardStatCards cards={data?.cards} {...shared} />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <StatusDonutChart data={data?.charts.by_status} {...shared} />
        <FacultyBarsChart data={data?.charts.by_faculty} {...shared} />
      </div>

      <SubmissionsTrendChart data={data?.charts.submissions_last_30_days} {...shared} />

      <RecentActivityList data={data?.recent_activity} {...shared} />
    </div>
  );
}
