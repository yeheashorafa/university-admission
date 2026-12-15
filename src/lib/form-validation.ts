export type FieldRule = {
  value: string | number | null | undefined;
  /** Defaults to true. */
  required?: boolean;
  email?: boolean;
  min?: number;
  max?: number;
};

export type FieldErrorMessages = {
  required: string;
  invalidEmail: string;
  outOfRange: (min?: number, max?: number) => string;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Returns a message per invalid field; an empty object means the values are valid. */
export function validateFields(
  rules: Record<string, FieldRule>,
  messages: FieldErrorMessages
): Record<string, string> {
  const errors: Record<string, string> = {};

  for (const [name, rule] of Object.entries(rules)) {
    const text = typeof rule.value === "string" ? rule.value.trim() : rule.value;
    const empty = text === "" || text === null || text === undefined;

    if (empty) {
      if (rule.required !== false) errors[name] = messages.required;
      continue;
    }

    if (rule.email && !EMAIL_PATTERN.test(String(text))) {
      errors[name] = messages.invalidEmail;
      continue;
    }

    if (rule.min !== undefined || rule.max !== undefined) {
      const numeric = Number(text);
      if (
        Number.isNaN(numeric) ||
        (rule.min !== undefined && numeric < rule.min) ||
        (rule.max !== undefined && numeric > rule.max)
      ) {
        errors[name] = messages.outOfRange(rule.min, rule.max);
      }
    }
  }

  return errors;
}
