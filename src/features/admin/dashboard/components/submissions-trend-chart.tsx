"use client";

import { useLocale, useTranslations } from "next-intl";
import type { AdminDashboardDayCount } from "@/services/admin-dashboard.service";
import { DashboardCardShell } from "./dashboard-card-shell";

const WIDTH = 600;
const HEIGHT = 180;
const PAD_TOP = 10;
const PAD_BOTTOM = 6;

type SubmissionsTrendChartProps = {
  data?: AdminDashboardDayCount[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
};

export function SubmissionsTrendChart({ data, isLoading, isError, onRetry }: SubmissionsTrendChartProps) {
  const t = useTranslations("admin.dashboard.overview");
  const locale = useLocale();
  const numberFormat = new Intl.NumberFormat(locale.startsWith("ar") ? "ar-EG-u-nu-latn" : locale);
  const dateFormat = new Intl.DateTimeFormat(locale.startsWith("ar") ? "ar-EG-u-nu-latn" : locale, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
  const formatDay = (date: string) => dateFormat.format(new Date(`${date}T00:00:00Z`));

  const days = data ?? [];
  const total = days.reduce((sum, day) => sum + day.count, 0);
  const peak = Math.max(0, ...days.map((day) => day.count));
  const max = Math.max(1, peak);
  const innerHeight = HEIGHT - PAD_TOP - PAD_BOTTOM;
  const stepX = days.length > 1 ? WIDTH / (days.length - 1) : 0;

  const points = days.map((day, index) => ({
    ...day,
    x: index * stepX,
    y: PAD_TOP + innerHeight - (day.count / max) * innerHeight,
  }));
  const line = points.map((point) => `${point.x},${point.y}`).join(" ");
  const area = points.length
    ? `0,${HEIGHT - PAD_BOTTOM} ${line} ${WIDTH},${HEIGHT - PAD_BOTTOM}`
    : "";
  const middle = days[Math.floor(days.length / 2)];

  return (
    <DashboardCardShell
      title={t("charts.trend")}
      description={t("charts.trendDescription")}
      isLoading={isLoading}
      isError={isError}
      isEmpty={days.length === 0}
      onRetry={onRetry}
      skeletonClassName="h-52"
    >
      {/* Time always runs left to right, also in RTL locales. */}
      <div dir="ltr">
        <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
          <span>{t("charts.trendPeak", { value: numberFormat.format(peak) })}</span>
          <span>{t("charts.trendTotal", { value: numberFormat.format(total) })}</span>
        </div>

        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          preserveAspectRatio="none"
          className="h-44 w-full"
          role="img"
          aria-label={t("charts.trend")}
        >
          {[0, 0.5, 1].map((ratio) => {
            const y = PAD_TOP + innerHeight * ratio;
            return (
              <line
                key={ratio}
                x1="0"
                x2={WIDTH}
                y1={y}
                y2={y}
                className="stroke-border"
                strokeDasharray="4 4"
                vectorEffect="non-scaling-stroke"
              />
            );
          })}
          <polygon points={area} className="fill-secondary/15" />
          <polyline
            points={line}
            fill="none"
            className="stroke-secondary"
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
          {points.map((point) => (
            <circle key={point.date} cx={point.x} cy={point.y} r="6" fill="transparent">
              <title>{`${formatDay(point.date)}: ${numberFormat.format(point.count)}`}</title>
            </circle>
          ))}
        </svg>

        {total === 0 ? (
          <p className="mt-3 text-center text-xs text-muted-foreground">{t("charts.trendEmpty")}</p>
        ) : null}

        {/* Isolated: the chart runs left to right, but an Arabic date still reads day then month. */}
        <div data-trend-dates className="mt-1 flex justify-between text-xs text-muted-foreground">
          <bdi>{days[0] ? formatDay(days[0].date) : ""}</bdi>
          <bdi>{middle ? formatDay(middle.date) : ""}</bdi>
          <bdi>{days.length ? formatDay(days[days.length - 1].date) : ""}</bdi>
        </div>
      </div>
    </DashboardCardShell>
  );
}
