"use client";

import { useTranslations } from "next-intl";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { useLocale } from "next-intl";
import {
  FileText,
  FolderKanban,
  Search,
  Sparkles,
  GraduationCap,
  ArrowRight,
  ShieldCheck,

  LayoutDashboard,
  Building2,
  ClipboardList,
  Layers,
  UserCheck,
  Lock,
} from "lucide-react";
import { routes, withLocale } from "@/constants/routes";
import { useCurrentAuth } from "@/hooks/use-current-auth";
import { isAdminRole, isStudentRole } from "@/constants/roles";
import { getAdminNavigationItems } from "@/constants/admin-navigation";
import { useStudentApplicationsQuery } from "@/hooks/queries/use-application-queries";

const emptySubscribe = () => () => {};

export function LandingPortalHero() {
  const messagesT = useTranslations();
  const locale = useLocale();
  const { user, isAuthenticated, role } = useCurrentAuth();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const { data: apiApps } = useStudentApplicationsQuery();
  const studentApps = Array.isArray(apiApps) ? apiApps : [];
  const latestApp = studentApps[0];

  const newAppHref = !isAuthenticated
    ? routes.register
    : isStudentRole(role)
      ? routes.newApplication
      : routes.admin;

  const myAppsHref = !isAuthenticated
    ? routes.login
    : isStudentRole(role)
      ? routes.applications
      : routes.admin;

  const isStudent = mounted && isAuthenticated && isStudentRole(role);
  const isAdmin = mounted && isAuthenticated && isAdminRole(role);
  // Shortcuts follow the role's navigation map, so a role never sees a page it cannot open.
  const allowedAdminHrefs = new Set(getAdminNavigationItems(role).map((item) => item.href));

  return (
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-b from-[#eaf7e7] via-[#d9efd4] to-[#f7fff5] dark:from-[#12360b] dark:via-[#0d2b08] dark:to-[#081e05] p-6 sm:p-10 lg:p-14 text-slate-900 dark:text-white shadow-2xl">
      {/* Background Decorative Lighting */}
      <div className="absolute -end-24 -top-24 size-96 rounded-full bg-[#76BC21]/20 dark:bg-[#76BC21]/15 blur-3xl pointer-events-none" />
      <div className="absolute -start-24 -bottom-24 size-96 rounded-full bg-[#0396E9]/15 dark:bg-[#0396E9]/10 blur-3xl pointer-events-none" />

      <div className="relative z-10 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
        {/* Left / Main Text Column */}
        <div className="space-y-6 lg:col-span-7">
          {/* Institutional Badge */}
          <div className="inline-flex items-center gap-2 rounded-full bg-[#12360b]/10 dark:bg-white/10 px-4 py-1.5 backdrop-blur-md border border-[#12360b]/15 dark:border-white/15">
            <span className="flex size-2 rounded-full bg-[#256b12] dark:bg-[#76BC21] animate-pulse" />
            <span className="text-xs font-extrabold tracking-wide text-[#205b0f] dark:text-[#76BC21]">
              {messagesT("landing.landingPortalHero.span1")}
            </span>
          </div>

          {/* Hero Title */}
          <h1 className="text-3xl font-black leading-tight sm:text-4xl lg:text-5xl text-slate-900 dark:text-white">
            {messagesT.rich("landing.landingPortalHero.title", {
              highlight: (chunks) => (
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#1b6b0e] via-[#2d9118] to-[#40b822] dark:from-[#76BC21] dark:via-[#8bd63a] dark:to-[#a6f054]">
                  {chunks}
                </span>
              ),
            })}
          </h1>

          {/* Subtitle */}
          <p className="max-w-2xl text-sm leading-relaxed text-slate-700 dark:text-slate-200/90 sm:text-base">
            {messagesT("landing.landingPortalHero.p1")}
          </p>

          {/* Primary Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href={withLocale(locale, newAppHref)}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#76BC21] px-6 text-sm font-black text-[#0d2b08] shadow-lg shadow-[#76BC21]/25 hover:bg-[#86cd29] transition active:scale-95"
            >
              <FileText className="size-5" />
              <span>
                {isAdmin
                  ? messagesT("navigation.adminPanel")
                  : messagesT("navigation.submitNewApplication")}
              </span>
            </Link>

            <Link
              href={withLocale(locale, myAppsHref)}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-[#0d2b08]/20 dark:border-white/25 bg-[#0d2b08]/10 dark:bg-white/10 px-6 text-sm font-bold text-[#0d2b08] dark:text-white backdrop-blur-sm hover:bg-[#0d2b08]/15 dark:hover:bg-white/20 transition active:scale-95"
            >
              <FolderKanban className="size-5 text-[#256b12] dark:text-[#76BC21]" />
              <span>
                {isAdmin
                  ? messagesT("landing.landingPortalHero.span2")
                  : messagesT("navigation.myApplications")}
              </span>
            </Link>
          </div>

          {/* Institutional Key Metrics */}
          <div className="pt-4 border-t border-[#0d2b08]/15 dark:border-white/10 grid grid-cols-4 gap-2 text-center sm:text-start">
            <div>
              <p className="text-lg sm:text-xl font-black text-[#256b12] dark:text-[#76BC21]">
                12+
              </p>
              <p className="text-2xs text-slate-600 dark:text-slate-300">
                {messagesT("landing.landingPortalHero.p2")}
              </p>
            </div>
            <div>
              <p className="text-lg sm:text-xl font-black text-[#256b12] dark:text-[#76BC21]">
                80+
              </p>
              <p className="text-2xs text-slate-600 dark:text-slate-300">
                {messagesT("landing.landingPortalHero.p3")}
              </p>
            </div>
            <div>
              <p className="text-lg sm:text-xl font-black text-[#256b12] dark:text-[#76BC21]">
                98%
              </p>
              <p className="text-2xs text-slate-600 dark:text-slate-300">
                {messagesT("landing.landingPortalHero.p4")}
              </p>
            </div>
            <div>
              <p className="text-lg sm:text-xl font-black text-[#0284c7] dark:text-[#0396E9]">
                100%
              </p>
              <p className="text-2xs text-slate-600 dark:text-slate-300">
                {messagesT("landing.landingPortalHero.p5")}
              </p>
            </div>
          </div>
        </div>

        {/* Right Preview Column: Dynamic according to Auth State */}
        <div className="lg:col-span-5">
          {/* CASE A: LOGGED IN STUDENT CARD */}
          {isStudent ? (
            <div className="relative rounded-2xl border border-[#0d2b08]/15 dark:border-white/20 bg-white/70 dark:bg-white/10 p-5 backdrop-blur-xl shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-[#0d2b08]/10 dark:border-white/15 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="size-9 rounded-xl bg-[#256b12]/15 dark:bg-[#76BC21]/20 flex items-center justify-center text-[#256b12] dark:text-[#76BC21]">
                    <GraduationCap className="size-5" />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                      {user?.name ??
                        (messagesT("landing.landingPortalHero.p6"))}
                    </p>
                    <p className="text-2xs text-slate-600 dark:text-slate-300">
                      {user?.email ??
                        (messagesT("landing.landingPortalHero.p7"))}
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-[#256b12]/15 dark:bg-[#76BC21]/20 px-2.5 py-0.5 text-2xs font-extrabold text-[#256b12] dark:text-[#76BC21] border border-[#256b12]/20 dark:border-[#76BC21]/30">
                  {messagesT("landing.landingPortalHero.span3", { value0: studentApps.length, value1: studentApps.length })}
                </span>
              </div>

              {latestApp ? (
                <div className="space-y-3 rounded-xl bg-white/80 dark:bg-black/40 p-4 border border-[#0d2b08]/10 dark:border-white/10">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-black text-[#256b12] dark:text-[#76BC21]">
                      {latestApp.applicationNo}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#0396E9]/15 dark:bg-[#0396E9]/20 px-2.5 py-0.5 text-2xs font-bold text-[#0284c7] dark:text-[#0396E9] border border-[#0396E9]/30">
                      <ClipboardList className="size-3" />
                      {latestApp.status}
                    </span>
                  </div>

                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {latestApp.programName}
                    </p>
                    <p className="text-2xs text-slate-600 dark:text-slate-300">
                      {latestApp.facultyName}
                    </p>
                  </div>

                  <div className="flex items-center justify-between rounded-lg bg-[#256b12]/10 dark:bg-[#76BC21]/15 p-3 border border-[#256b12]/20 dark:border-[#76BC21]/30">
                    <div className="space-y-0.5">
                      <p className="text-2xs font-bold text-[#256b12] dark:text-[#76BC21]">
                        {messagesT("landing.landingPortalHero.p8")}
                      </p>
                      <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                        {messagesT("landing.landingPortalHero.p9")}
                      </p>
                    </div>
                    <Link
                      href={withLocale(locale, routes.applications)}
                      className="inline-flex h-8 items-center justify-center rounded-lg bg-[#76BC21] px-3 text-2xs font-black text-[#0d2b08] hover:bg-[#86cd29] transition"
                    >
                      {messagesT("landing.landingPortalHero.Link1")}
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl bg-white/80 dark:bg-black/40 p-4 border border-[#0d2b08]/10 dark:border-white/10 text-center space-y-2">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    {messagesT("landing.landingPortalHero.p10")}
                  </p>
                  <Link
                    href={withLocale(locale, routes.newApplication)}
                    className="inline-flex h-9 items-center justify-center rounded-lg bg-[#76BC21] px-4 text-xs font-black text-[#0d2b08] hover:bg-[#86cd29] transition"
                  >
                    {messagesT("landing.landingFinalCta.span2")}
                  </Link>
                </div>
              )}
            </div>
          ) : isAdmin ? (
            /* CASE B: LOGGED IN ADMIN / STAFF CARD */
            <div className="relative rounded-2xl border border-[#0d2b08]/15 dark:border-white/20 bg-white/70 dark:bg-white/10 p-5 backdrop-blur-xl shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-[#0d2b08]/10 dark:border-white/15 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="size-9 rounded-xl bg-[#0396E9]/20 flex items-center justify-center text-[#0284c7] dark:text-[#0396E9]">
                    <UserCheck className="size-5" />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                      {user?.name ??
                        (messagesT("landing.landingPortalHero.p11"))}
                    </p>
                    <p className="text-2xs text-slate-600 dark:text-slate-300 capitalize">
                      {role}
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-[#0396E9]/20 px-2.5 py-0.5 text-2xs font-extrabold text-[#0284c7] dark:text-[#0396E9] border border-[#0396E9]/30">
                  {messagesT("navigation.adminPanel")}
                </span>
              </div>

              <div className="space-y-2.5">
                <Link
                  href={withLocale(locale, routes.admin)}
                  className="flex items-center justify-between rounded-xl bg-white/60 dark:bg-white/5 p-3 border border-[#0d2b08]/10 dark:border-white/10 text-xs text-slate-800 dark:text-white hover:bg-white/90 dark:hover:bg-white/10 transition"
                >
                  <div className="flex items-center gap-2">
                    <FolderKanban className="size-4 text-[#256b12] dark:text-[#76BC21]" />
                    <span>
                      {messagesT("landing.landingPortalHero.span4")}
                    </span>
                  </div>
                  <ArrowRight className="size-4 rtl:rotate-180 text-slate-500 dark:text-slate-400" />
                </Link>

                {allowedAdminHrefs.has(routes.adminManualReview) && (
                <Link
                  href={withLocale(locale, routes.adminManualReview)}
                  className="flex items-center justify-between rounded-xl bg-white/60 dark:bg-white/5 p-3 border border-[#0d2b08]/10 dark:border-white/10 text-xs text-slate-800 dark:text-white hover:bg-white/90 dark:hover:bg-white/10 transition"
                >
                  <div className="flex items-center gap-2">
                    <Sparkles className="size-4 text-purple-600 dark:text-purple-400" />
                    <span>
                      {messagesT("admin.manualReview.employeeTitle")}
                    </span>
                  </div>
                  <ArrowRight className="size-4 rtl:rotate-180 text-slate-500 dark:text-slate-400" />
                </Link>
                )}

                {allowedAdminHrefs.has(routes.adminDocumentVerification) && (
                <Link
                  href={withLocale(locale, routes.adminDocumentVerification)}
                  className="flex items-center justify-between rounded-xl bg-white/60 dark:bg-white/5 p-3 border border-[#0d2b08]/10 dark:border-white/10 text-xs text-slate-800 dark:text-white hover:bg-white/90 dark:hover:bg-white/10 transition"
                >
                  <div className="flex items-center gap-2">
                    <LayoutDashboard className="size-4 text-[#0284c7] dark:text-[#0396E9]" />
                    <span>
                      {messagesT("admin.documentVerification.title")}
                    </span>
                  </div>
                  <ArrowRight className="size-4 rtl:rotate-180 text-slate-500 dark:text-slate-400" />
                </Link>
                )}
              </div>

              <div className="pt-2">
                <Link
                  href={withLocale(locale, routes.admin)}
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#0396E9] text-xs font-black text-white shadow-md hover:bg-[#0396E9]/90 transition"
                >
                  <LayoutDashboard className="size-4" />
                  <span>
                    {messagesT("landing.landingPortalHero.span5")}
                  </span>
                </Link>
              </div>
            </div>
          ) : (
            /* CASE C: GUEST / UNAUTHENTICATED (GENERIC PUBLIC PORTAL PREVIEW CARD) */
            <div className="relative rounded-2xl border border-[#0d2b08]/15 dark:border-white/20 bg-white/70 dark:bg-white/10 p-5 backdrop-blur-xl shadow-2xl space-y-4">
              {/* Header of Public Portal Preview */}
              <div className="flex items-center justify-between border-b border-[#0d2b08]/10 dark:border-white/15 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="size-9 rounded-xl bg-[#256b12]/15 dark:bg-[#76BC21]/20 flex items-center justify-center text-[#256b12] dark:text-[#76BC21]">
                    <GraduationCap className="size-5" />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                      {messagesT("landing.landingPortalHero.p12")}
                    </p>
                    <p className="text-2xs text-slate-600 dark:text-slate-300">
                      {messagesT("landing.landingPortalHero.p13")}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-center rounded-full bg-[#256b12]/15 dark:bg-[#76BC21]/20 px-3 py-1 text-xs font-extrabold text-[#256b12] dark:text-[#76BC21] border border-[#256b12]/20 dark:border-[#76BC21]/30">
                  <p className="">
                    {messagesT("landing.landingPortalHero.p14")}{" "}
                  </p>
                </div>
              </div>

              {/* 3 Public Service Preview Feature Cards */}
              <div className="space-y-2.5">
                {/* Feature 1 */}
                <div className="rounded-xl bg-white/80 dark:bg-black/30 p-3 border border-[#0d2b08]/10 dark:border-white/10 space-y-1">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                    <Building2 className="size-4 text-[#256b12] dark:text-[#76BC21]" />
                    <span>
                      {messagesT("landing.landingPortalHero.span6")}
                    </span>
                  </div>
                  <p className="text-2xs text-slate-600 dark:text-slate-300 leading-relaxed ps-6">
                    {messagesT("landing.landingPortalHero.p15")}
                  </p>
                </div>

                {/* Feature 2 */}
                <div className="rounded-xl bg-white/80 dark:bg-black/30 p-3 border border-[#0d2b08]/10 dark:border-white/10 space-y-1">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                    <Search className="size-4 text-[#0284c7] dark:text-[#0396E9]" />
                    <span>
                      {messagesT("landing.landingPortalHero.span7")}
                    </span>
                  </div>
                  <p className="text-2xs text-slate-600 dark:text-slate-300 leading-relaxed ps-6">
                    {messagesT("landing.landingPortalHero.p16")}
                  </p>
                </div>

                {/* Feature 3 */}
                <div className="rounded-xl bg-white/80 dark:bg-black/30 p-3 border border-[#0d2b08]/10 dark:border-white/10 space-y-1">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                    <ClipboardList className="size-4 text-[#256b12] dark:text-[#76BC21]" />
                    <span>
                      {messagesT("landing.landingPortalHero.span8")}
                    </span>
                  </div>
                  <p className="text-2xs text-slate-600 dark:text-slate-300 leading-relaxed ps-6">
                    {messagesT("landing.landingPortalHero.p17")}
                  </p>
                </div>
              </div>

              {/* 4 Feature Badges at Bottom */}
              <div className="pt-2 border-t border-[#0d2b08]/10 dark:border-white/10 grid grid-cols-2 gap-2 text-2xs font-extrabold text-slate-700 dark:text-slate-200">
                <div className="flex items-center gap-1.5 rounded-lg bg-white/60 dark:bg-white/5 p-1.5 border border-[#0d2b08]/10 dark:border-white/10">
                  <Layers className="size-3.5 text-[#256b12] dark:text-[#76BC21]" />
                  <span>{messagesT("landing.landingPortalHero.span9")}</span>
                </div>
                <div className="flex items-center gap-1.5 rounded-lg bg-white/60 dark:bg-white/5 p-1.5 border border-[#0d2b08]/10 dark:border-white/10">
                  <Sparkles className="size-3.5 text-purple-600 dark:text-purple-300" />
                  <span>{messagesT("landing.landingPortalHero.span10")}</span>
                </div>
                <div className="flex items-center gap-1.5 rounded-lg bg-white/60 dark:bg-white/5 p-1.5 border border-[#0d2b08]/10 dark:border-white/10">
                  <ShieldCheck className="size-3.5 text-[#0284c7] dark:text-[#0396E9]" />
                  <span>{messagesT("landing.landingPortalHero.span11")}</span>
                </div>
              </div>

              {/* Action Button for Guest */}
              <div className="pt-1">
                <Link
                  href={withLocale(locale, routes.register)}
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#76BC21] text-xs font-black text-[#0d2b08] shadow-md hover:bg-[#86cd29] transition active:scale-95"
                >
                  <Lock className="size-4" />
                  <span>
                    {messagesT("landing.landingPortalHero.span12")}
                  </span>
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
