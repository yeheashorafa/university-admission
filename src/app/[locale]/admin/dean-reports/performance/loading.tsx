import { PerformanceSkeleton, StatisticsSkeleton } from "@/features/admin/dean-reports/skeletons";

export default function Loading() {
  return (
    <div className="flex flex-col gap-8">
      <PerformanceSkeleton />
      <StatisticsSkeleton />
    </div>
  );
}
