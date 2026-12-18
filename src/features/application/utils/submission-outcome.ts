/** Statuses an application only reaches once the submit request has been saved. */
const SUBMITTED_STATUSES = new Set(["submitted", "under_review", "forwarded_to_department_head", "accepted"]);

/**
 * Asks the backend whether the application was saved as submitted. Used after a
 * submit request fails: the application may have been stored even though something
 * after the save (such as sending an email) errored, and then the student must see
 * a success, not a failure. Any failure of this check counts as "not submitted".
 */
export async function isApplicationSubmitted(
  applicationId: string | number,
  fetchApplication: (id: string | number) => Promise<{ status?: string | null }>,
): Promise<boolean> {
  try {
    const application = await fetchApplication(applicationId);
    const status = String(application?.status ?? "").trim();
    return SUBMITTED_STATUSES.has(status);
  } catch {
    return false;
  }
}
