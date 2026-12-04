"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { PortalFooter } from "@/components/layouts/portal-footer";
import { PortalNavbar } from "@/components/layouts/portal-navbar";
import { routes, withLocale } from "@/constants/routes";

type SocialResearchPageProps = {
  applicationId?: string;
};

export function SocialResearchUnavailableState() {
  const locale = useLocale();
  const t = useTranslations("socialResearch");

  return (
    <section className="w-full max-w-2xl rounded-[28px] border border-border bg-card p-8 text-center shadow-[0px_12px_35px_rgba(118,188,33,0.07)]">
      <h1 className="text-2xl font-bold text-primary md:text-3xl">
        {t("unavailableTitle")}
      </h1>
      <p className="mt-4 leading-8 text-muted-foreground">
        {t("unavailableDescription")}
      </p>
      <Link
        href={withLocale(locale, routes.status)}
        className="mt-6 inline-flex h-11 items-center justify-center rounded-[16px] bg-primary px-6 text-sm font-bold text-primary-foreground transition hover:bg-primary/90"
      >
        {t("backToStatus")}
      </Link>
    </section>
  );
}

export function SocialResearchPage({ applicationId }: SocialResearchPageProps) {
  void applicationId;

  return (
    <main className="min-h-screen bg-background text-foreground">
      <PortalNavbar activePath={routes.socialResearch} />

      <div className="app-container flex flex-1 items-center justify-center py-12 md:py-20">
        <SocialResearchUnavailableState />
      </div>

      <PortalFooter />
    </main>
  );
}
