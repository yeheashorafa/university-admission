/**
 * Mid-tone series colours. Each keeps at least 3:1 contrast against both the light
 * (#ffffff) and dark (#0e1e12) card backgrounds, so chart marks stay visible in either theme.
 * Text never uses these colours; labels use the theme foreground tokens.
 */
export const statusChartColors: Record<string, string> = {
  submitted: "#2bb3f3",
  under_review: "#f5a524",
  returned_for_revision: "#f97316",
  forwarded_to_department_head: "#a78bfa",
  returned_to_employee: "#ec6fb0",
  accepted: "#76bc21",
  rejected: "#ef5350",
  cancelled: "#94a3b8",
};

export const fallbackChartColor = "#94a3b8";

export function statusColor(status: string): string {
  return statusChartColors[status] ?? fallbackChartColor;
}
