import { StalledSkeleton } from "@/features/admin/dean-reports/performance-tab";
import { DetailsSkeleton } from "@/features/admin/dean-reports/skeletons";

export default function Loading() {
  return (
    <div className="flex flex-col gap-6">
      <StalledSkeleton />
      <DetailsSkeleton />
    </div>
  );
}
