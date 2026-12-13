export type DayCount = { date: string; count: number };

const DAY_MS = 86_400_000;
const toTime = (date: string) => Date.parse(`${date}T00:00:00Z`);

/** One row for every day from the first to the last, with zero for a day that is not listed. */
export function fillDays(rows: DayCount[]): DayCount[] {
  if (rows.length === 0) return [];
  const counts = new Map(rows.map((row) => [row.date, row.count]));
  const dates = [...counts.keys()].sort();
  const last = toTime(dates[dates.length - 1]);
  const days: DayCount[] = [];
  for (let time = toTime(dates[0]); time <= last; time += DAY_MS) {
    const date = new Date(time).toISOString().slice(0, 10);
    days.push({ date, count: counts.get(date) ?? 0 });
  }
  return days;
}

/**
 * Daily bars up to 90 days; a longer range is summed into weeks starting on Sunday.
 * A week is named by the first of its days inside the range.
 */
export function registrationSeries(rows: DayCount[]): { weekly: boolean; points: DayCount[] } {
  const days = fillDays(rows);
  if (days.length <= 90) return { weekly: false, points: days };

  const points: DayCount[] = [];
  for (const day of days) {
    if (points.length === 0 || new Date(toTime(day.date)).getUTCDay() === 0) points.push({ ...day });
    else points[points.length - 1].count += day.count;
  }
  return { weekly: true, points };
}
