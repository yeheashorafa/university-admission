"use client";

import { FieldError } from "@/components/ui/field-error";
import { useFormErrors } from "@/hooks/use-form-errors";
import { Modal } from "@/components/ui/modal";
import { useState, useMemo } from "react";
import { useTranslations } from "next-intl";
import { X, Eye, EyeOff } from "lucide-react";
import { AdminCustomSelect } from "@/components/ui/admin-custom-select";
import type { AuthUser, UserRole } from "@/services/auth.service";
import type { AdminUserPayload } from "@/services/admin-users.service";
import { userRoles } from "@/constants/roles";
import { useCurrentAuth } from "@/hooks/use-current-auth";

type UserFormModalProps = {
  open: boolean;
  mode: "create" | "edit";
  user?: AuthUser | null;
  onClose: () => void;
  onSubmit: (user: AdminUserPayload, id?: string | number) => void;
};

const roles: UserRole[] = [
  userRoles.student,
  userRoles.admissionEmployee,
  userRoles.departmentHead,
  userRoles.admissionDean,
  userRoles.admin,
];

export function UserFormModal({
  open,
  mode,
  user,
  onClose,
  onSubmit,
}: UserFormModalProps) {
  if (!open) return null;

  return (
    <UserFormModalContent
      key={`${mode}-${user?.id ?? "new"}`}
      mode={mode}
      user={user}
      onClose={onClose}
      onSubmit={onSubmit}
    />
  );
}

type UserFormModalContentProps = {
  mode: "create" | "edit";
  user?: AuthUser | null;
  onClose: () => void;
  onSubmit: (payload: AdminUserPayload, id?: string | number) => void;
};

function UserFormModalContent({
  mode,
  user,
  onClose,
  onSubmit,
}: UserFormModalContentProps) {
  const t = useTranslations("admin");
  const tValidation = useTranslations("admin.formValidation");
  const { errors, validate, clearError } = useFormErrors();
  const { role: currentUserRole } = useCurrentAuth();

  const availableRoles = useMemo(() => {
    if (currentUserRole !== userRoles.admin) {
      return roles.filter((r) => r !== userRoles.admin && r !== userRoles.admissionDean);
    }
    return roles;
  }, [currentUserRole]);

  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [role, setRole] = useState<UserRole>(user?.role ?? userRoles.student);
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [mismatch, setMismatch] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showPasswordConfirmation, setShowPasswordConfirmation] = useState(false);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const passwordRequired = mode === "create";
    if (
      !validate({
        name: { value: name },
        email: { value: email, email: true },
        password: { value: password, required: passwordRequired },
        passwordConfirmation: { value: passwordConfirmation, required: passwordRequired || password.length > 0 },
      })
    ) {
      return;
    }

    const payload: AdminUserPayload = {
      name,
      email,
      phone,
      roles: [role],
    };

    if (password) {
      if (password !== passwordConfirmation) {
        setMismatch(true);
        return;
      }
      payload.password = password;
      payload.password_confirmation = passwordConfirmation;
    }

    onSubmit(payload, user?.id);
  }

  return (
    <Modal onClose={onClose} overlayClassName="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 px-4" className="w-full max-w-xl rounded-2xl border border-border bg-card shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-border px-6 py-4 sticky top-0 bg-card z-10">
          <div>
            <h2 className="text-xl font-bold text-primary">
              {mode === "create" ? t("users.createUser") : t("users.updateUser")}
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              {t("users.userFormDescription")}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            <X className="size-5" />
          </button>
        </div>

        <form noValidate onSubmit={handleSubmit} className="grid gap-5 p-6">
          <FormField label={t("users.form.name")}>
            <input
              value={name}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? "name-error" : undefined}
              onChange={(event) => {
                  setName(event.target.value);
                  clearError("name");
                }}
              className={`h-12 w-full rounded-xl border ${errors.name ? "border-destructive" : "border-border"} bg-card px-4 text-sm font-semibold text-foreground outline-none transition hover:border-primary/50 hover:bg-muted/40 focus:border-primary focus:ring-2 focus:ring-primary/15`}
            />
              <FieldError name="name" message={errors.name} />
          </FormField>

          <FormField label={t("users.form.email")}>
            <input
              type="email"
              value={email}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? "email-error" : undefined}
              onChange={(event) => {
                  setEmail(event.target.value);
                  clearError("email");
                }}
              className={`h-12 w-full rounded-xl border ${errors.email ? "border-destructive" : "border-border"} bg-card px-4 text-sm font-semibold text-foreground outline-none transition hover:border-primary/50 hover:bg-muted/40 focus:border-primary focus:ring-2 focus:ring-primary/15`}
            />
              <FieldError name="email" message={errors.email} />
          </FormField>

          <FormField label={t("users.form.phone")}>
            <input
              type="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              className="h-12 w-full rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground outline-none transition hover:border-primary/50 hover:bg-muted/40 focus:border-primary focus:ring-2 focus:ring-primary/15"
            />
          </FormField>

          {(mode === "create" || password.length > 0) ? (
            <>
              <FormField label={t("users.form.password")}>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    aria-invalid={Boolean(errors.password)}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      clearError("password");
                      setMismatch(false);
                    }}
                    placeholder={mode === "edit" ? t("users.form.leaveEmpty") : ""}
                    className="h-12 w-full rounded-xl border border-border bg-card px-4 pe-11 text-sm font-semibold text-foreground outline-none transition hover:border-primary/50 hover:bg-muted/40 focus:border-primary focus:ring-2 focus:ring-primary/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((current) => !current)}
                    className="absolute inset-y-0 end-3 flex items-center text-muted-foreground transition hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                  </button>
                </div>
                <FieldError name="password" message={errors.password} />
              </FormField>

              <FormField label={t("users.form.passwordConfirmation")}>
                <div className="relative">
                  <input
                    type={showPasswordConfirmation ? "text" : "password"}
                    value={passwordConfirmation}
                    aria-invalid={Boolean(errors.passwordConfirmation) || mismatch}
                    onChange={(event) => {
                      setPasswordConfirmation(event.target.value);
                      clearError("passwordConfirmation");
                      setMismatch(false);
                    }}
                    placeholder={mode === "edit" ? t("users.form.leaveEmpty") : ""}
                    className="h-12 w-full rounded-xl border border-border bg-card px-4 pe-11 text-sm font-semibold text-foreground outline-none transition hover:border-primary/50 hover:bg-muted/40 focus:border-primary focus:ring-2 focus:ring-primary/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswordConfirmation((current) => !current)}
                    className="absolute inset-y-0 end-3 flex items-center text-muted-foreground transition hover:text-foreground"
                  >
                    {showPasswordConfirmation ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                  </button>
                </div>
                <FieldError
                  name="passwordConfirmation"
                  message={errors.passwordConfirmation ?? (mismatch ? tValidation("passwordMismatch") : undefined)}
                />
              </FormField>
            </>
          ) : (
            <FormField label={t("users.form.password")}>
               <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder={t("users.form.leaveEmpty")}
                  className="h-12 w-full rounded-xl border border-border bg-card px-4 pe-11 text-sm font-semibold text-foreground outline-none transition hover:border-primary/50 hover:bg-muted/40 focus:border-primary focus:ring-2 focus:ring-primary/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((current) => !current)}
                  className="absolute inset-y-0 end-3 flex items-center text-muted-foreground transition hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                </button>
              </div>
            </FormField>
          )}

          <div className="grid gap-5">
            <AdminCustomSelect
              id="role"
              label={t("users.form.role")}
              value={role}
              onChange={(value) => setRole(value as UserRole)}
              options={availableRoles.map((item) => ({
                value: item,
                label: item,
              }))}
            />
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:justify-end mt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-11 rounded-xl border border-border px-5 text-sm font-bold text-foreground transition hover:bg-muted"
            >
              {t("users.cancel")}
            </button>

            <button
              type="submit"
              className="h-11 rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground transition hover:bg-primary/90"
            >
              {mode === "create" ? t("users.create") : t("users.save")}
            </button>
          </div>
        </form>
    </Modal>
  );
}

type FormFieldProps = {
  label: string;
  children: React.ReactNode;
};

function FormField({ label, children }: FormFieldProps) {
  return (
    <label className="space-y-2">
      <span className="block text-sm font-medium text-muted-foreground">
        {label}
      </span>
      {children}
    </label>
  );
}