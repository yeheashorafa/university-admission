import type { AdminAdmissionCycle } from "@/services/admin.service";

export type AdmissionCycleStatus = "open" | "upcoming" | "closed" | "inactive";

export const semesterValues = ["first", "second", "summer"] as const;

/**
 * Derives the display status of a cycle. A cycle is "open" only while it is
 * active and today falls within its registration window (same rule as the
 * backend's `AdmissionCycle::isOpen()`).
 */
export function getAdmissionCycleStatus(
  cycle: Pick<AdminAdmissionCycle, "is_active" | "starts_at" | "ends_at">,
  today: string = new Date().toISOString().slice(0, 10)
): AdmissionCycleStatus {
  if (!cycle.is_active) return "inactive";
  if (cycle.starts_at > today) return "upcoming";
  if (cycle.ends_at < today) return "closed";
  return "open";
}
