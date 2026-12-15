"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { validateFields, type FieldRule } from "@/lib/form-validation";

/** Field-level validation with localized messages, so forms can use noValidate. */
export function useFormErrors() {
  const t = useTranslations("admin.formValidation");
  const [errors, setErrors] = useState<Record<string, string>>({});

  function validate(rules: Record<string, FieldRule>): boolean {
    const next = validateFields(rules, {
      required: t("required"),
      invalidEmail: t("invalidEmail"),
      outOfRange: (min, max) =>
        min !== undefined && max !== undefined
          ? t("between", { min, max })
          : t("atLeast", { min: min ?? 0 }),
    });
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function clearError(name: string) {
    setErrors((current) => {
      if (!(name in current)) return current;
      const { [name]: _removed, ...rest } = current;
      void _removed;
      return rest;
    });
  }

  return { errors, validate, clearError };
}
