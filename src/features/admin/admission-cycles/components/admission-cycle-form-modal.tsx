"use client";

import { Modal } from "@/components/ui/modal";
import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { extractApiError } from "@/lib/api/api-error";
import {
  useCreateAdmissionCycleMutation,
  useUpdateAdmissionCycleMutation,
} from "@/hooks/queries/use-admin-queries";
import type { AdminAdmissionCycle } from "@/services/admin.service";
import { semesterValues } from "../data/admission-cycles.data";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  cycle: AdminAdmissionCycle | null;
};

const formSchema = z
  .object({
    name: z.string().trim().min(1, "required"),
    name_ar: z.string().trim(),
    academic_year: z.string().trim().min(1, "required"),
    academic_year_ar: z.string().trim(),
    semester: z.enum(semesterValues),
    starts_at: z.string().min(1, "required"),
    ends_at: z.string().min(1, "required"),
    is_active: z.boolean(),
  })
  .refine((v) => !v.starts_at || !v.ends_at || v.ends_at > v.starts_at, {
    path: ["ends_at"],
    message: "endAfterStart",
  });

type FormValues = z.infer<typeof formSchema>;

const emptyValues: FormValues = {
  name: "",
  name_ar: "",
  academic_year: "",
  academic_year_ar: "",
  semester: "first",
  starts_at: "",
  ends_at: "",
  is_active: false,
};

const inputClass =
  "h-11 w-full rounded-lg border border-border bg-background px-4 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary";

export function AdmissionCycleFormModal({ isOpen, onClose, cycle }: Props) {
  const t = useTranslations("admin.admissionCycles");
  const isEditing = !!cycle;

  const createMutation = useCreateAdmissionCycleMutation();
  const updateMutation = useUpdateAdmissionCycleMutation();
  const isPending = createMutation.isPending || updateMutation.isPending;

  const {
    register,
    handleSubmit,
    reset,
    control,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: emptyValues,
  });

  const isActive = useWatch({ control, name: "is_active" });

  useEffect(() => {
    if (!isOpen) return;
    reset(
      cycle
        ? {
            name: cycle.name ?? "",
            name_ar: cycle.name_ar ?? "",
            academic_year: cycle.academic_year ?? "",
            academic_year_ar: cycle.academic_year_ar ?? "",
            semester: cycle.semester,
            starts_at: cycle.starts_at,
            ends_at: cycle.ends_at,
            is_active: cycle.is_active,
          }
        : emptyValues
    );
  }, [isOpen, cycle, reset]);

  if (!isOpen) return null;

  const fieldError = (message?: string) =>
    message ? <p className="text-xs text-destructive">{t(`validation.${message}`)}</p> : null;

  const onSubmit = (values: FormValues) => {
    const payload = {
      ...values,
      name_ar: values.name_ar || null,
      academic_year_ar: values.academic_year_ar || null,
    };
    const options = {
      onSuccess: () => {
        toast.success(isEditing ? t("savedSuccessfully") : t("createdSuccessfully"));
        onClose();
      },
      onError: (error: unknown) => {
        toast.error(extractApiError(error).message || t("saveFailed"));
      },
    };

    if (cycle) {
      updateMutation.mutate({ id: cycle.id, payload }, options);
    } else {
      createMutation.mutate(payload, options);
    }
  };

  return (
    <Modal onClose={onClose} overlayClassName="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4" className="w-full max-w-xl overflow-hidden rounded-xl bg-card shadow-2xl">
        <header className="flex items-center justify-between border-b border-border p-5">
          <h2 className="text-xl font-bold text-foreground">
            {isEditing ? t("editCycle") : t("newCycle")}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("cancel")}
            className="rounded-lg p-1.5 text-muted-foreground transition hover:bg-muted"
          >
            <X className="size-5" />
          </button>
        </header>

        <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4 p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block space-y-2">
              <span className="block text-sm font-medium text-muted-foreground">{t("nameEn")}</span>
              <input {...register("name")} className={inputClass} />
              {fieldError(errors.name?.message)}
            </label>
            <label className="block space-y-2">
              <span className="block text-sm font-medium text-muted-foreground">{t("nameAr")}</span>
              <input {...register("name_ar")} dir="rtl" className={inputClass} />
            </label>
            <label className="block space-y-2">
              <span className="block text-sm font-medium text-muted-foreground">{t("academicYearEn")}</span>
              <input {...register("academic_year")} placeholder="2026/2027" className={inputClass} />
              {fieldError(errors.academic_year?.message)}
            </label>
            <label className="block space-y-2">
              <span className="block text-sm font-medium text-muted-foreground">{t("academicYearAr")}</span>
              <input {...register("academic_year_ar")} dir="rtl" className={inputClass} />
            </label>
          </div>

          <label className="block space-y-2">
            <span className="block text-sm font-medium text-muted-foreground">{t("semester")}</span>
            <select {...register("semester")} className={inputClass}>
              {semesterValues.map((value) => (
                <option key={value} value={value}>
                  {t(`semesters.${value}`)}
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block space-y-2">
              <span className="block text-sm font-medium text-muted-foreground">{t("startsAt")}</span>
              <input type="date" {...register("starts_at")} className={inputClass} />
              {fieldError(errors.starts_at?.message)}
            </label>
            <label className="block space-y-2">
              <span className="block text-sm font-medium text-muted-foreground">{t("endsAt")}</span>
              <input type="date" {...register("ends_at")} className={inputClass} />
              {fieldError(errors.ends_at?.message)}
            </label>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-border p-4">
            <div>
              <span className="text-base font-medium text-foreground">{t("registrationEnabled")}</span>
              <p className="text-xs text-muted-foreground">{t("registrationEnabledHint")}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isActive}
              onClick={() => setValue("is_active", !isActive)}
              className={cn(
                "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors",
                isActive ? "bg-primary" : "bg-muted"
              )}
            >
              <span
                className={cn(
                  "inline-block size-4 rounded-full bg-white transition-all",
                  isActive ? "start-6" : "start-1",
                  "absolute"
                )}
              />
            </button>
          </div>

          <div className="mt-6 flex justify-end gap-3 border-t border-border pt-4">
            <button
              type="button"
              onClick={onClose}
              className="h-11 rounded-lg border border-border px-5 text-sm font-bold text-foreground transition hover:bg-muted"
            >
              {t("cancel")}
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="h-11 rounded-lg bg-primary px-5 text-sm font-bold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-50"
            >
              {t("saveCycle")}
            </button>
          </div>
        </form>
    </Modal>
  );
}
