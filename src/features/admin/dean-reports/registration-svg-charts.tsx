import { useFormatter, useLocale, useTranslations } from "next-intl";
import type { DayCount } from "./registration-series";

/*
 * SVG charts of the registration page. One hue (the theme's primary) for magnitude, a tooltip on every mark,
 * no motion. In Arabic the time axes run from right to left.
 */

const useRtl = () => useLocale().startsWith("ar");

/** A column per day or week, against the largest one. */
export function TimeColumns({ points, label }: { points: DayCount[]; label: (point: DayCount) => string }) {
  const rtl = useRtl();
  const max = Math.max(1, ...points.map((point) => point.count));
  const slot = 100 / points.length;
  const ends = points.length > 1 ? [points[0], points[points.length - 1]] : points;

  return (
    <div className="p-5">
      <p className="mb-1 text-xs tabular-nums text-muted-foreground">{max}</p>
      <svg data-chart="time" role="img" aria-label={label(points[0])} width="100%" height="160" className="block">
        {points.map((point, index) => {
          const x = (rtl ? points.length - 1 - index : index) * slot;
          const height = (point.count / max) * 156;
          return (
            <g key={point.date} data-date={point.date} data-count={point.count}>
              <title>{label(point)}</title>
              {/* The invisible column keeps the tooltip reachable on short and empty days. */}
              <rect x={`${x}%`} y="0" width={`${slot}%`} height="160" fill="transparent" />
              <rect
                x={`${x + slot * 0.15}%`}
                y={159 - height}
                width={`${slot * 0.7}%`}
                height={height}
                rx="2"
                className="fill-primary"
              />
            </g>
          );
        })}
        <line x1="0" x2="100%" y1="159.5" y2="159.5" className="stroke-border" />
      </svg>
      <div className="mt-1 flex justify-between text-xs text-muted-foreground">
        {ends.map((point) => (
          <span key={point.date}>{point.date}</span>
        ))}
      </div>
    </div>
  );
}

export type HeatCell = { weekday: number; hour: number; count: number };

/** Names of the weekdays, Sunday first, in the page's language. */
export function useWeekdayNames() {
  const format = useFormatter();
  // 2026-03-15 was a Sunday.
  return Array.from({ length: 7 }, (_, day) =>
    format.dateTime(new Date(Date.UTC(2026, 2, 15 + day)), { weekday: "long", timeZone: "UTC" }),
  );
}

const CELL = 28;
const NAMES = 72;
const WIDTH = NAMES + CELL * 24;

/** Weekdays by hours. A slot without submissions stays empty. */
export function WeekHeatmap({ cells }: { cells: HeatCell[] }) {
  const t = useTranslations("admin.deanReports.registration.heatmap");
  const rtl = useRtl();
  const days = useWeekdayNames();
  const max = Math.max(1, ...cells.map((cell) => cell.count));
  const counts = new Map(cells.map((cell) => [`${cell.weekday}-${cell.hour}`, cell.count]));
  const x = (hour: number) => (rtl ? (23 - hour) * CELL : NAMES + hour * CELL);

  return (
    <div className="p-5">
      <div className="overflow-x-auto">
        <svg data-chart="heatmap" role="img" aria-label={t("title")} viewBox={`0 0 ${WIDTH} ${CELL * 7 + 20}`} className="block w-full min-w-[640px]">
          {days.map((name, weekday) => (
            <g key={name}>
              <text
                x={rtl ? WIDTH : 0}
                y={weekday * CELL + CELL / 2}
                textAnchor="start"
                direction={rtl ? "rtl" : "ltr"}
                dominantBaseline="central"
                className="fill-muted-foreground text-[11px]"
              >
                {name}
              </text>
              {Array.from({ length: 24 }, (_, hour) => {
                const count = counts.get(`${weekday}-${hour}`);
                return (
                  <rect
                    key={hour}
                    data-cell={`${weekday}-${hour}`}
                    data-count={count}
                    x={x(hour) + 1}
                    y={weekday * CELL + 1}
                    width={CELL - 2}
                    height={CELL - 2}
                    rx="4"
                    className={count ? "fill-primary" : "fill-muted"}
                    fillOpacity={count ? 0.25 + 0.75 * (count / max) : 1}
                  >
                    {count ? <title>{t("cell", { day: name, hour, count })}</title> : null}
                  </rect>
                );
              })}
            </g>
          ))}
          {Array.from({ length: 24 }, (_, hour) => (
            <text key={hour} x={x(hour) + CELL / 2} y={CELL * 7 + 14} textAnchor="middle" className="fill-muted-foreground text-[11px] tabular-nums">
              {hour}
            </text>
          ))}
        </svg>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">{t("scale", { max })}</p>
    </div>
  );
}
