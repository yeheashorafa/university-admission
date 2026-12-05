"use client";

import Link from "next/link";
import { useLocale , useTranslations} from "next-intl";
import {
  FileText,
  CheckCircle2,
  ArrowUpRight,
  GraduationCap,
  Sparkles,
  Layers,
} from "lucide-react";
import { routes, withLocale } from "@/constants/routes";
import { useCurrentAuth } from "@/hooks/use-current-auth";

export function LandingApplicationsPreview() {
  const messagesT = useTranslations();
  const locale = useLocale();
  const { isAuthenticated, role } = useCurrentAuth();

  const myAppsHref = !isAuthenticated
    ? routes.login
    : role === "student"
    ? routes.applications
    : routes.admin;

  const sampleApps = [
    {
      id: "app-5",
      appNo: "APP-2026-1005",
      program: messagesT("programsPage.programs.civilEngineering.title"),
      faculty: messagesT("application.programOptions.computer-engineering.faculty"),
      statusLabel: messagesT("landing.landingApplicationsPreview.text1"),
      statusBg: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30",
      progress: 30,
      nextAction: messagesT("landing.landingApplicationsPreview.text2"),
      actionText: messagesT("landing.landingApplicationsPreview.text3"),
      actionHref: routes.applications,
      btnClass: "bg-[#76BC21] text-[#0d2b08] hover:bg-[#86cd29]",
      icon: FileText,
    },
    {
      id: "app-6",
      appNo: "APP-2026-1006",
      program: messagesT("landing.landingApplicationsPreview.text4"),
      faculty: messagesT("application.programOptions.english.faculty"),
      statusLabel: messagesT("landing.landingApplicationsPreview.text5"),
      statusBg: "bg-[#76BC21]/15 text-[#76BC21] border-[#76BC21]/30",
      progress: 100,
      nextAction: messagesT("landing.landingApplicationsPreview.text6"),
      actionText: messagesT("landing.landingApplicationsPreview.text7"),
      actionHref: routes.profile,
      btnClass: "bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700",
      icon: CheckCircle2,
    },
  ];

  return (
    <section className="space-y-8 rounded-3xl border border-border bg-card p-6 md:p-10 shadow-sm">
      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-black text-[#76BC21]">
            <Layers className="size-4" />
            <span>{messagesT("landing.landingApplicationsPreview.span1")}</span>
          </div>
          <h2 className="text-2xl font-extrabold text-[#12360b] dark:text-[#8bd63a] md:text-3xl">
            {messagesT("landing.landingApplicationsPreview.h21")}
          </h2>
          <p className="max-w-2xl text-xs md:text-sm text-muted-foreground leading-relaxed">
            {messagesT("landing.landingApplicationsPreview.p1")}
          </p>
        </div>

        <div>
          <Link
            href={withLocale(locale, myAppsHref)}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#76BC21] px-5 text-xs font-black text-[#0d2b08] shadow transition hover:bg-[#86cd29] active:scale-95"
          >
            <span>{messagesT("landing.landingApplicationsPreview.span2")}</span>
            <ArrowUpRight className="size-4 rtl:rotate-180" />
          </Link>
        </div>
      </div>

      {/* 3 Realistic Application Cards */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {sampleApps.map((app) => {
          const Icon = app.icon;

          return (
            <div
              key={app.id}
              className="flex flex-col justify-between rounded-2xl border border-border bg-background p-6 shadow-2xs hover:border-[#76BC21]/40 hover:shadow-md transition duration-200"
            >
              <div className="space-y-4">
                {/* App Header & Status Pill */}
                <div className="flex items-center justify-between border-b border-border/60 pb-3">
                  <span className="font-mono text-xs font-black text-[#76BC21] bg-[#76BC21]/10 px-2.5 py-1 rounded-lg">
                    {app.appNo}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-2xs font-extrabold border ${app.statusBg}`}
                  >
                    <Icon className="size-3" />
                    {app.statusLabel}
                  </span>
                </div>

                {/* Progress bar */}
                <div className="space-y-1">
                  <div className="flex justify-between text-2xs font-bold text-muted-foreground">
                    <span>{messagesT("landing.landingApplicationsPreview.span3")}</span>
                    <span>{app.progress}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full bg-[#76BC21] transition-all duration-500"
                      style={{ width: `${app.progress}%` }}
                    />
                  </div>
                </div>

                {/* Program & Faculty */}
                <div className="space-y-1 pt-1">
                  <span className="text-2xs font-bold text-muted-foreground uppercase flex items-center gap-1">
                    <GraduationCap className="size-3.5 text-[#76BC21]" />
                    {messagesT("landing.landingApplicationsPreview.span4")}
                  </span>
                  <h3 className="text-base font-extrabold text-foreground">
                    {app.program}
                  </h3>
                  <p className="text-xs font-medium text-muted-foreground">
                    {app.faculty}
                  </p>
                </div>

                {/* Next Action Prompt */}
                <div className="rounded-xl bg-muted/60 p-3.5 border border-border/60 space-y-1">
                  <p className="text-2xs font-bold text-[#0396E9] flex items-center gap-1">
                    <Sparkles className="size-3" />
                    {messagesT("landing.landingApplicationsPreview.p2")}
                  </p>
                  <p className="text-xs font-bold text-foreground leading-snug">
                    {app.nextAction}
                  </p>
                </div>
              </div>

              {/* Action Button */}
              <div className="mt-6">
                <Link
                  href={withLocale(locale, app.actionHref)}
                  className={`inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl text-xs font-black shadow-xs transition active:scale-95 ${app.btnClass}`}
                >
                  <span>{app.actionText}</span>
                  <ArrowUpRight className="size-3.5 rtl:rotate-180" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
