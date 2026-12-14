import { localizedValue } from "@/lib/locale";
import type { PublicDocumentType } from "@/services/public-catalog.service";
import type { StudentDocument } from "@/services/documents.service";

/** The document type's name, from the catalog by `document_type_id` or the type sent with the document. */
export function documentTypeLabel(
  doc: StudentDocument,
  catalog: PublicDocumentType[] | undefined,
  locale: string,
): string | undefined {
  const type =
    catalog?.find((entry) => String(entry.id) === String(doc.document_type_id)) ?? doc.document_type;
  if (!type) return undefined;
  return localizedValue(locale, type.display_name_ar, type.display_name_en) || type.name;
}

const STATUS_CLASSES: Record<string, string> = {
  uploaded: "bg-primary/10 text-primary",
  pending: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  verified: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  rejected: "bg-destructive/10 text-destructive",
};

export function documentStatusKey(status: string | undefined): string {
  return `documents.statusLabels.${status && status in STATUS_CLASSES ? status : "unknown"}`;
}

export function documentStatusClass(status: string | undefined): string {
  return (status && STATUS_CLASSES[status]) || "bg-muted text-muted-foreground";
}
