import { getStaffDocumentFileUrl } from "@/services/employee.service";

/**
 * Opens a document in a new tab with a link signed at the moment of the click, because a link expires after
 * fifteen minutes. Call it straight from the click handler; it rejects when no link could be had.
 */
export async function openStaffDocumentFile(documentId: string | number): Promise<void> {
  // The tab is opened first, from the click, so the browser does not treat it as a popup.
  const tab = window.open("", "_blank");
  if (tab) tab.opener = null;
  try {
    // The API answers with a temporary signed link that needs no headers.
    const url = await getStaffDocumentFileUrl(documentId);
    if (tab) tab.location.href = url;
    else window.open(url, "_blank", "noopener,noreferrer");
  } catch (error) {
    tab?.close();
    throw error;
  }
}
