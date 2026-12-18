/**
 * Localised messages for the backend `errors.reason_code` values.
 *
 * Kept as a small standalone map (instead of the full next-intl message files)
 * because the shared API error handler runs outside React and must not pull the
 * entire message catalogue into every bundle. Any code missing here falls back
 * to the message sent by the backend.
 */
type Locale = "ar" | "en";

const REASON_CODE_MESSAGES: Record<string, Record<Locale, string>> = {
  secondary_record_lookup_blocked: {
    ar: "عدد محاولات التحقق كبير. يرجى المحاولة لاحقاً.",
    en: "Too many verification attempts. Please try again later.",
  },
  secondary_record_not_found: {
    ar: "لم نعثر على سجل ثانوية عامة مطابق. يرجى مراجعة الجامعة (دائرة القبول والتسجيل) لإضافة سجلك.",
    en: "No matching secondary school record was found. Please contact the university (Admissions and Registration) to have your record added.",
  },
  required_documents_unverified: {
    ar: "لا يمكن المتابعة قبل التحقق من جميع المستندات المطلوبة.",
    en: "All required documents must be verified before continuing.",
  },
  department_head_missing: {
    ar: "لا يوجد رئيس قسم معيّن لهذا البرنامج، لذا لا يمكن تحويل الطلب.",
    en: "No department head is assigned to this program, so the application cannot be forwarded.",
  },
  missing_required_documents: {
    ar: "يرجى رفع جميع المستندات الإلزامية قبل تقديم الطلب.",
    en: "Please upload all required documents before submitting the application.",
  },
  secondary_school_record_required: {
    ar: "سجل الثانوية العامة مطلوب قبل تقديم الطلب.",
    en: "A secondary school record is required before submitting the application.",
  },
  program_change_not_allowed: {
    ar: "لا يمكن تغيير البرنامج في الحالة الحالية للطلب.",
    en: "The program cannot be changed in the application's current state.",
  },
  application_already_cancelled: {
    ar: "تم إلغاء هذا الطلب مسبقًا.",
    en: "This application has already been cancelled.",
  },
  decision_already_made: {
    ar: "تم اتخاذ قرار بشأن هذا الطلب مسبقًا.",
    en: "A decision has already been made on this application.",
  },
  application_not_awaiting_decision: {
    ar: "هذا الطلب ليس بانتظار قرار حاليًا.",
    en: "This application is not awaiting a decision.",
  },
  application_state_changed: {
    ar: "تغيّرت حالة الطلب أثناء العملية. يرجى تحديث الصفحة والمحاولة مرة أخرى.",
    en: "The application state changed in the meantime. Please refresh and try again.",
  },
  branch_code_taken: {
    ar: "رمز الفرع مستخدم مسبقًا. يرجى اختيار رمز آخر.",
    en: "This branch code is already taken. Please choose another one.",
  },
};

function currentLocale(): Locale {
  if (typeof window === "undefined") return "en";
  const lang = document.documentElement.lang;
  if (lang) return lang.startsWith("ar") ? "ar" : "en";
  return window.location.pathname.startsWith("/ar") ? "ar" : "en";
}

/** Returns the localised message for a known reason code, otherwise undefined. */
export function getReasonCodeMessage(reasonCode?: string | null): string | undefined {
  if (!reasonCode || !Object.hasOwn(REASON_CODE_MESSAGES, reasonCode)) return undefined;
  return REASON_CODE_MESSAGES[reasonCode][currentLocale()];
}

/** Reads `errors.reason_code`, which may arrive as a string or a string array. */
export function readReasonCode(errors: unknown): string | undefined {
  if (!errors || typeof errors !== "object") return undefined;
  const value = (errors as Record<string, unknown>).reason_code;
  const first = Array.isArray(value) ? value[0] : value;
  return typeof first === "string" && first ? first : undefined;
}
