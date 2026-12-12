export const APP_TIME_ZONE = "Asia/Gaza";

type AppDateTimeOptions = Omit<Intl.DateTimeFormatOptions, "timeZone"> & {
  locale?: string;
};

export function formatAppDateTime(
  value: unknown,
  { locale, ...options }: AppDateTimeOptions = {},
): string {
  if (!(value instanceof Date) && typeof value !== "string" && typeof value !== "number") {
    return "";
  }

  const date = value instanceof Date ? value : new Date(value);
  if (!Number.isFinite(date.getTime())) return "";

  return new Intl.DateTimeFormat(locale, { ...options, timeZone: APP_TIME_ZONE }).format(date);
}

/** Formats a length of time given in minutes as days, hours and minutes, e.g. "يومان و9 ساعات و35 دقيقة". */
export function formatDurationMinutes(totalMinutes: number, locale: string): string {
  const minutes = Math.round(totalMinutes);
  const parts = (
    [
      ["day", Math.floor(minutes / 1440)],
      ["hour", Math.floor((minutes % 1440) / 60)],
      ["minute", minutes % 60],
    ] as const
  )
    .filter(([unit, value]) => value > 0 || (unit === "minute" && minutes === 0))
    .map(([unit, value]) =>
      new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay: "long" }).format(value),
    );
  return new Intl.ListFormat(locale, { type: "conjunction" }).format(parts);
}
