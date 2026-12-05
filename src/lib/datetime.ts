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
