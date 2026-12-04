"use client";
 
import { useLocale, useTranslations } from "next-intl";
import { UserCircle2, Loader2 } from "lucide-react";
import { useAuthStore } from "@/stores/auth.store";
import { getStudentDisplayName } from "@/lib/adapters/student-profile-adapter";
import type { StudentProfile } from "@/services/profile.service";

type ProfileHeaderProps = {
  profile?: StudentProfile | null;
  nationalId?: string;
  isLoading: boolean;
  isError: boolean;
};

export function ProfileHeader({ profile, nationalId: passedNationalId, isLoading, isError }: ProfileHeaderProps) {
  const locale = useLocale();
  const t = useTranslations("profile");
  const user = useAuthStore((state) => state.user);

  if (isError) {
    return (
      <section className="relative overflow-hidden rounded-xl border border-border bg-card p-6 shadow-[0px_4px_20px_rgba(0,77,64,0.05)] md:p-8">
        <div className="flex items-center gap-5">
           <div className="flex size-20 shrink-0 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
             <UserCircle2 className="size-12" />
           </div>
           <div>
             <h1 className="text-2xl font-bold text-destructive md:text-3xl">
               {t("profileLoadError")}
             </h1>
           </div>
        </div>
      </section>
    );
  }

  const fullName = getStudentDisplayName(profile, user, locale);
  const nationalId = passedNationalId || t("unavailable");

  return (
    <section className="relative overflow-hidden rounded-xl border border-border bg-card p-6 shadow-[0px_4px_20px_rgba(0,77,64,0.05)] md:p-8">
      <div className="pointer-events-none absolute -end-20 -top-20 size-56 rounded-full bg-primary/5 blur-3xl" />

      <div className="relative z-10 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-5">
          <div className="flex size-20 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            {isLoading ? <Loader2 className="size-8 animate-spin" /> : <UserCircle2 className="size-12" />}
          </div>

          <div>
            <p className="mb-1 text-xs font-bold text-muted-foreground uppercase tracking-wider">
              {t("studentProfile")}
            </p>

            <h1 className="text-2xl font-bold text-primary md:text-3xl">
              {fullName}
            </h1>

            <p className="mt-1 text-xs text-muted-foreground font-mono">
              {t("nationalId")}: {nationalId}
            </p>
          </div>
        </div>

        <span className="w-max rounded-full bg-primary/10 px-4 py-2 text-xs font-bold text-primary">
          {profile?.email || user?.email || t("activeStudent")}
        </span>
      </div>
    </section>
  );
}