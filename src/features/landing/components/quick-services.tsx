"use client";

import Link from "next/link";
import { useLocale , useTranslations} from "next-intl";
import {
  FileText,
  Search,
  ArrowUpRight,
  FolderKanban,
  FileCheck2,
} from "lucide-react";
import { routes, withLocale } from "@/constants/routes";
import { useCurrentAuth } from "@/hooks/use-current-auth";

export function QuickServices() {
  const messagesT = useTranslations();
  const locale = useLocale();
  const { isAuthenticated, role } = useCurrentAuth();

  const newAppHref = !isAuthenticated
    ? routes.register
    : role === "student"
    ? routes.newApplication
    : routes.admin;

  const myAppsHref = !isAuthenticated
    ? routes.login
    : role === "student"
    ? routes.applications
    : routes.admin;

  const docsHref = !isAuthenticated
    ? routes.login
    : role === "student"
    ? routes.documents
    : routes.admin;

  const statusHref = !isAuthenticated
    ? routes.login
    : role === "student"
    ? routes.status
    : routes.admin;

  const services = [
    {
      title: messagesT("navigation.submitNewApplication"),
      description: messagesT("landing.quickServices.text1"),
      icon: FileText,
      href: newAppHref,
      actionText: messagesT("landing.quickServices.text2"),
      badgeText: messagesT("landing.quickServices.text3"),
      badgeColor: "bg-[#76BC21]/15 text-[#76BC21] border-[#76BC21]/30",
    },
    {
      title: messagesT("landing.quickServices.text4"),
      description: messagesT("landing.quickServices.text5"),
      icon: FolderKanban,
      href: myAppsHref,
      actionText: messagesT("landing.quickServices.text6"),
      badgeText: messagesT("landing.quickServices.text7"),
      badgeColor: "bg-[#76BC21]/15 text-[#76BC21] border-[#76BC21]/30",
    },
    {
      title: messagesT("landing.quickServices.text8"),
      description: messagesT("landing.quickServices.text9"),
      icon: Search,
      href: statusHref,
      actionText: messagesT("navigation.trackStatus"),
      badgeText: messagesT("landing.quickServices.text10"),
      badgeColor: "bg-[#0396E9]/10 text-[#0396E9] border-[#0396E9]/30",
    },
    {
      title: messagesT("landing.quickServices.text11"),
      description: messagesT("landing.quickServices.text12"),
      icon: FileCheck2,
      href: docsHref,
      actionText: messagesT("landing.quickServices.text13"),
      badgeText: messagesT("landing.quickServices.text14"),
      badgeColor: "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/30",
    },
  ];

  return (
    <section className="space-y-8 rounded-3xl border border-border bg-card p-6 md:p-10 shadow-sm">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-black text-[#76BC21]">
            <FolderKanban className="size-4" />
            <span>{messagesT("landing.quickServices.span1")}</span>
          </div>
          <h2 className="text-2xl font-extrabold text-[#12360b] dark:text-[#8bd63a] md:text-3xl">
            {messagesT("landing.quickServices.h21")}
          </h2>
          <p className="max-w-2xl text-xs md:text-sm text-muted-foreground leading-relaxed">
            {messagesT("landing.quickServices.p1")}
          </p>
        </div>
      </div>

      {/* Services 6 Grid Cards */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {services.map((service, idx) => {
          const Icon = service.icon;

          return (
            <div
              key={idx}
              className="group flex flex-col justify-between rounded-2xl border border-border bg-background p-6 shadow-2xs hover:border-[#76BC21]/40 hover:shadow-md transition duration-200"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex size-12 items-center justify-center rounded-2xl bg-[#76BC21]/10 text-[#76BC21] group-hover:scale-110 transition duration-300">
                    <Icon className="size-6" />
                  </div>
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-2xs font-extrabold border ${service.badgeColor}`}
                  >
                    {service.badgeText}
                  </span>
                </div>

                <div>
                  <h3 className="text-base font-extrabold text-foreground leading-tight">
                    {service.title}
                  </h3>
                  <p className="mt-1.5 text-xs text-muted-foreground leading-relaxed">
                    {service.description}
                  </p>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-border/60">
                <Link
                  href={withLocale(locale, service.href)}
                  className="inline-flex items-center gap-1 text-xs font-black text-[#76BC21] hover:underline"
                >
                  <span>{service.actionText}</span>
                  <ArrowUpRight className="size-4 rtl:rotate-180" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
