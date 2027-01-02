"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/*
 * Loading shapes of the dean pages. Each follows the grid, the card count and roughly the heights of the loaded
 * page, so that it does not jump when the figures arrive.
 */

export function Bone({ className }: { className: string }) {
  return <Skeleton className={cn("rounded-md bg-muted", className)} />;
}

/** Announces the loading once; the bones themselves say nothing. */
export function SkeletonStatus({ className, children }: { className?: string; children: ReactNode }) {
  const t = useTranslations("admin.deanReports.page");
  return (
    <div role="status" aria-busy="true" className={className}>
      <span className="sr-only">{t("p2")}</span>
      {children}
    </div>
  );
}

/** The five stages and their scope line. */
export function PipelineSkeleton() {
  return (
    <div data-skeleton="pipeline">
      <div className="grid grid-cols-5">
        {[0, 1, 2, 3, 4].map((stage) => (
          <div key={stage} className="border-t-2 border-border px-2 pt-4 sm:px-4">
            <Bone className="h-4 w-16 max-w-full" />
            <Bone className="mt-2 h-12 w-12" />
            {/* Room for the bottleneck caption. */}
            <div className="mt-1 h-4" />
          </div>
        ))}
      </div>
      <Bone className="mt-3 h-4 w-56" />
    </div>
  );
}

/** Body heights are measured from the loaded cards with a few rows of data. */
function ChartCardSkeleton({ body, description = true }: { body: string; description?: boolean }) {
  return (
    <div data-skeleton-card className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="border-b border-border px-5 py-4">
        <Bone className="h-7 w-40" />
        {description && <Bone className="mt-2 h-4 w-64 max-w-full" />}
      </div>
      <div className="p-5">
        <Bone className={cn("w-full", body)} />
      </div>
    </div>
  );
}

/** The definitions line, the three funnel figures and the faculty list. */
export function OverviewSkeleton() {
  return (
    <SkeletonStatus className="flex flex-col gap-6">
      <Bone className="h-5 w-96 max-w-full" />
      <div data-skeleton-card className="grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-border bg-border">
        {[0, 1, 2].map((figure) => (
          <div key={figure} className="bg-card px-4 py-3">
            <Bone className="h-4 w-16" />
            <Bone className="mt-2 h-8 w-12" />
          </div>
        ))}
      </div>
      <div data-skeleton-card className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="border-b border-border px-5 py-4">
          <Bone className="h-6 w-32" />
        </div>
        {[0, 1, 2].map((row) => (
          <div key={row} className="px-5 py-3">
            <Bone className="h-6 w-full" />
          </div>
        ))}
      </div>
    </SkeletonStatus>
  );
}

/** The answer line, the definitions line, then the table on wide screens and the faculty cards on a phone. */
export function AcademicsSkeleton() {
  return (
    <SkeletonStatus className="flex flex-col gap-4">
      <Bone className="h-7 w-full max-w-2xl" />
      <Bone className="h-5 w-96 max-w-full" />
      <div data-skeleton-card className="hidden overflow-hidden rounded-xl border border-border bg-card md:block">
        <div className="border-b border-border bg-muted/40 px-4 py-3">
          <Bone className="h-4 w-full" />
        </div>
        {[0, 1, 2, 3].map((row) => (
          <div key={row} className="border-b border-border px-4 py-4 last:border-b-0">
            <Bone className="h-6 w-full" />
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-3 md:hidden">
        {[0, 1, 2].map((card) => (
          <div key={card} data-skeleton-card className="rounded-xl border border-border bg-card">
            <div className="border-b border-border px-4 py-3">
              <Bone className="h-6 w-40 max-w-full" />
            </div>
            <div className="grid grid-cols-2 gap-px bg-border">
              {[0, 1, 2, 3].map((figure) => (
                <div key={figure} className="bg-card px-4 py-3">
                  <Bone className="h-4 w-20" />
                  <Bone className="mt-1 h-7 w-12" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </SkeletonStatus>
  );
}

/** The two figures and the time-in-status chart, which follow the date-filtered reports. */
export function PerformanceSkeleton() {
  return (
    <SkeletonStatus className="flex flex-col gap-8">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        {[0, 1].map((card) => (
          <div key={card} data-skeleton-card className="min-h-[186px] rounded-xl border border-border bg-card p-5">
            <div className="flex items-center justify-between">
              <Bone className="h-4 w-28" />
              <Bone className="size-9 rounded-lg" />
            </div>
            <Bone className="mt-4 h-9 w-24" />
            <Bone className="mt-3 h-4 w-40 max-w-full" />
          </div>
        ))}
      </div>
      <div className="flex flex-col">
        <ChartCardSkeleton body="h-9" />
        <div className="h-11" />
      </div>
    </SkeletonStatus>
  );
}

/** The scope line and the four statistics cards. */
export function StatisticsSkeleton() {
  return (
    <SkeletonStatus className="flex flex-col gap-8">
      <Bone className="h-5 w-96 max-w-full" />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        {["h-[178px]", "h-[275px]", "h-[175px]", "h-[267px]"].map((body, index) => (
          <ChartCardSkeleton key={index} body={body} description={false} />
        ))}
      </div>
    </SkeletonStatus>
  );
}

/** The scope line, the five funnel stages and the closed advanced details. */
export function RegistrationSkeleton() {
  return (
    <SkeletonStatus className="flex flex-col gap-6">
      <Bone className="h-5 w-80 max-w-full" />
      <div data-skeleton-card className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="border-b border-border px-5 py-4">
          <Bone className="h-7 w-40" />
          <Bone className="mt-2 h-4 w-64 max-w-full" />
        </div>
        <div className="grid grid-cols-1 gap-px bg-border sm:grid-cols-5">
          {[0, 1, 2, 3, 4].map((step) => (
            <div key={step} className="bg-card px-5 py-4">
              <Bone className="h-4 w-20" />
              <Bone className="mt-2 h-8 w-12" />
              <Bone className="mt-2 h-5 w-14" />
            </div>
          ))}
        </div>
      </div>
      <div data-skeleton-card className="rounded-xl border border-border bg-card px-5 py-4">
        <Bone className="h-5 w-32" />
      </div>
    </SkeletonStatus>
  );
}

/** A closed "advanced details" line. */
export function DetailsSkeleton() {
  return (
    <SkeletonStatus>
      <div data-skeleton-card className="rounded-xl border border-border bg-card px-5 py-4">
        <Bone className="h-5 w-32" />
      </div>
    </SkeletonStatus>
  );
}
