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
  confirmation_link_invalid: {
    ar: "رابط التأكيد غير صالح أو استُخدم من قبل.",
    en: "This confirmation link is not valid or was already used.",
  },
  confirmation_link_expired: {
    ar: "انتهت صلاحية رابط التأكيد. سجّل من جديد.",
    en: "This confirmation link has expired. Register again.",
  },
  registration_details_taken: {
    ar: "تعذّر إنشاء الحساب بهذه البيانات. سجّل من جديد.",
    en: "The account could not be created with these details. Register again.",
  },
  secondary_record_lookup_blocked: {
    ar: "عدد محاولات التحقق كبير. يرجى المحاولة لاحقاً.",
    en: "Too many verification attempts. Please try again later.",
  },
  secondary_record_not_found: {
    ar: "تعذّر التحقق من هذا المعرّف تلقائياً. تأكد من صحته، وإن استمرت المشكلة فراجع دائرة القبول والتسجيل.",
    en: "This identifier could not be verified automatically. Check it, and if the problem continues contact Admissions and Registration.",
  },
  secondary_record_unconfirmed: {
    ar: "بيانات الثانوية التي أدخلها الطالب غير مؤكدة. أكّدها بمطابقتها مع الشهادة قبل تحويل الطلب أو اتخاذ القرار.",
    en: "The secondary school data the student typed is unconfirmed. Confirm it against the certificate before forwarding or deciding.",
  },
  secondary_certificate_required: {
    ar: "ارفع شهادة الثانوية العامة قبل التقديم: لا يوجد لك سجل مستورد ولا يُقبل التعهد بها.",
    en: "Upload your secondary school certificate before submitting: there is no imported record for you, so a pledge is not accepted.",
  },
  secondary_certificate_missing: {
    ar: "أرفق شهادة الثانوية العامة بالطلب قبل تأكيد السجل.",
    en: "Attach the secondary school certificate to the application before confirming the record.",
  },
  secondary_record_locked: {
    ar: "سجل الثانوية مؤكد ولا يمكن تغييره.",
    en: "The secondary school record is confirmed and cannot be changed.",
  },
  secondary_record_locked_in_review: {
    ar: "الطلب قيد المراجعة، فلا يمكن تعديل بيانات الثانوية الآن.",
    en: "The application is under review, so the secondary school data cannot be changed now.",
  },
  secondary_record_already_confirmed: {
    ar: "سجل الثانوية مؤكد مسبقاً.",
    en: "The secondary school record is already confirmed.",
  },
  application_type_required: {
    ar: "اختر نوع الطلب قبل التقديم.",
    en: "Choose the application type before submitting.",
  },
  documents_not_cleared: {
    ar: "لا يمكن المتابعة: يوجد مستند مرفوض أو بانتظار المراجعة.",
    en: "Cannot continue: a document is rejected or still waiting for review.",
  },
  program_required: {
    ar: "اختر برنامجاً قبل تقديم الطلب.",
    en: "Select a program before submitting the application.",
  },
  replacement_reviewer_missing: {
    ar: "لا يمكن تعطيل هذا المستخدم: لديه طلبات مفتوحة ولا يوجد موظف آخر يستلمها.",
    en: "This user cannot be deactivated: they have open applications and no one else is available to take them over.",
  },
  branch_in_use: {
    ar: "لا يمكن حذف الفرع لأنه مستخدم. عطّله بدلاً من ذلك.",
    en: "The branch is in use and cannot be deleted. Deactivate it instead.",
  },
  document_type_in_use: {
    ar: "لا يمكن حذف نوع المستند لأن هناك مستندات تستخدمه.",
    en: "The document type cannot be deleted because documents use it.",
  },
  secondary_record_missing: {
    ar: "لا يوجد للطالب سجل ثانوية عامة لمراجعته.",
    en: "The student has no secondary school record to review.",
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

const SERVER_ERROR_MESSAGES: Record<Locale, string> = {
  ar: "حدث خطأ في الخادم. يرجى المحاولة لاحقاً.",
  en: "Something went wrong on the server. Please try again later.",
};

/** For a 5xx answer: whatever the server wrote there is not meant for the user. */
export function getServerErrorMessage(): string {
  return SERVER_ERROR_MESSAGES[currentLocale()];
}

/** Reads `errors.reason_code`, which may arrive as a string or a string array. */
export function readReasonCode(errors: unknown): string | undefined {
  if (!errors || typeof errors !== "object") return undefined;
  const value = (errors as Record<string, unknown>).reason_code;
  const first = Array.isArray(value) ? value[0] : value;
  return typeof first === "string" && first ? first : undefined;
}
