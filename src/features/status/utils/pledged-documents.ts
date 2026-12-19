/** Documents still owed: a pledged one can be uploaded while the application waits for review. */
export function pledgedDocumentTypeIds(application: { status?: string; documentPledges?: string[] }): string[] {
  const waiting = application.status === "submitted" || application.status === "under_review";
  return waiting ? application.documentPledges ?? [] : [];
}
