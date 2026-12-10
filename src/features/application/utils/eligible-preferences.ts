/**
 * Splits selected program preferences into those the student is still eligible for
 * and those they are not. When the eligibility response has no usable id list the
 * selection is left untouched (the backend remains the final authority).
 */
export function splitEligiblePreferences(
  selectedIds: readonly (string | number)[],
  eligibleProgramIds: unknown
): { kept: (string | number)[]; removed: (string | number)[] } {
  if (!Array.isArray(eligibleProgramIds)) {
    return { kept: [...selectedIds], removed: [] };
  }

  const eligible = new Set(eligibleProgramIds.map(String));
  const kept: (string | number)[] = [];
  const removed: (string | number)[] = [];
  for (const id of selectedIds) {
    (eligible.has(String(id)) ? kept : removed).push(id);
  }
  return { kept, removed };
}
