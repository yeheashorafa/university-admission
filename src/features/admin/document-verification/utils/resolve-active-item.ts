import type { VerificationQueueItem } from "../data/document-verification.data";

export type ActiveItemStatus = "ok" | "no-pending-for-application" | "empty-queue";

export type ResolvedActiveItem = {
  item: VerificationQueueItem | null;
  status: ActiveItemStatus;
};

/** True when the queue item belongs to the application the page was opened for. */
export function itemBelongsToApplication(item: VerificationQueueItem, routeApplicationId: string): boolean {
  return item.id === routeApplicationId || String(item.applicationId) === routeApplicationId;
}

/**
 * Chooses the item the page shows and acts on.
 *
 * - Opened for one application (`routeApplicationId`): only that application's items are
 *   eligible. There is never a fallback to another application's first item.
 * - Opened without one (general queue): the selected item, else the first item.
 */
export function resolveActiveItem({
  queue,
  selectedId,
  routeApplicationId,
}: {
  queue: readonly VerificationQueueItem[];
  selectedId?: string | null;
  routeApplicationId?: string | null;
}): ResolvedActiveItem {
  if (routeApplicationId) {
    const own = queue.filter((item) => itemBelongsToApplication(item, routeApplicationId));
    if (own.length === 0) return { item: null, status: "no-pending-for-application" };
    const selected = selectedId ? own.find((item) => item.id === selectedId) : undefined;
    return { item: selected ?? own[0], status: "ok" };
  }

  if (queue.length === 0) return { item: null, status: "empty-queue" };
  const selected = selectedId ? queue.find((item) => item.id === selectedId) : undefined;
  return { item: selected ?? queue[0], status: "ok" };
}
