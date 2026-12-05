"use client";

import Link from "next/link";
import { useLocale , useTranslations} from "next-intl";
import {
  Building2,
  GraduationCap,
  ChevronRight,
  Sparkles,
  Award,
  BookOpen,
} from "lucide-react";
import { routes, withLocale } from "@/constants/routes";

export function LandingFacultiesPreview() {
  const messagesT = useTranslations();
  const locale = useLocale();

  const faculties = [
    {
      name: messagesT("application.programOptions.data-ai.faculty"),
      count: messagesT("landing.landingFacultiesPreview.text1"),
      minAvg: messagesT("landing.landingFacultiesPreview.text2"),
      icon: Sparkles,
      desc: messagesT("landing.landingFacultiesPreview.text3"),
      colorBadge: "bg-[#76BC21]/15 text-[#76BC21] border-[#76BC21]/30",
    },
    {
      name: messagesT("application.programOptions.computer-engineering.faculty"),
      count: messagesT("landing.landingFacultiesPreview.text4"),
      minAvg: messagesT("landing.landingFacultiesPreview.text5"),
      icon: Building2,
      desc: messagesT("landing.landingFacultiesPreview.text6"),
      colorBadge: "bg-[#0396E9]/10 text-[#0396E9] border-[#0396E9]/30",
    },
    {
      name: messagesT("landing.landingFacultiesPreview.text7"),
      count: messagesT("landing.landingFacultiesPreview.text8"),
      minAvg: messagesT("landing.landingFacultiesPreview.text9"),
      icon: Award,
      desc: messagesT("landing.landingFacultiesPreview.text10"),
      colorBadge: "bg-[#76BC21]/15 text-[#76BC21] border-[#76BC21]/30",
    },
    {
      name: messagesT("programsPage.faculties.healthSciences.title"),
      count: messagesT("landing.landingFacultiesPreview.text11"),
      minAvg: messagesT("landing.landingFacultiesPreview.text2"),
      icon: GraduationCap,
      desc: messagesT("landing.landingFacultiesPreview.text12"),
      colorBadge: "bg-[#0396E9]/10 text-[#0396E9] border-[#0396E9]/30",
    },
  ];

  return (
    <section className="space-y-8 rounded-3xl border border-border bg-card p-6 md:p-10 shadow-sm">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-black text-[#76BC21]">
            <Building2 className="size-4" />
            <span>{messagesT("landing.landingFacultiesPreview.span1")}</span>
          </div>
          <h2 className="text-2xl font-extrabold text-[#12360b] dark:text-[#8bd63a] md:text-3xl">
            {messagesT("landing.landingFacultiesPreview.h21")}
          </h2>
          <p className="max-w-2xl text-xs md:text-sm text-muted-foreground leading-relaxed">
            {messagesT("landing.landingFacultiesPreview.p1")}
          </p>
        </div>

        <div>
          <Link
            href={withLocale(locale, routes.programs)}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#76BC21]/40 bg-[#76BC21]/10 px-5 text-xs font-extrabold text-[#76BC21] hover:bg-[#76BC21]/20 transition"
          >
            <BookOpen className="size-4" />
            <span>{messagesT("landing.landingFacultiesPreview.span2")}</span>
            <ChevronRight className="size-4 rtl:rotate-180" />
          </Link>
        </div>
      </div>

      {/* 4 Major Faculties Grid */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {faculties.map((fac, idx) => {
          const Icon = fac.icon;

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
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-2xs font-extrabold border ${fac.colorBadge}`}
                  >
                    {fac.minAvg}
                  </span>
                </div>

                <div>
                  <h3 className="text-base font-extrabold text-foreground leading-tight">
                    {fac.name}
                  </h3>
                  <p className="mt-1 text-2xs font-bold text-[#76BC21]">
                    {fac.count}
                  </p>
                </div>

                <p className="text-xs text-muted-foreground leading-relaxed">
                  {fac.desc}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-border/60 flex items-center justify-between">
                <span className="text-2xs font-bold text-muted-foreground">
                  {messagesT("application.steps.admissionType.degrees.bachelor.title")}
                </span>

                <Link
                  href={withLocale(locale, routes.programs)}
                  className="text-xs font-bold text-[#76BC21] hover:underline flex items-center gap-1"
                >
                  <span>{messagesT("landing.landingFacultiesPreview.span3")}</span>
                  <ChevronRight className="size-3.5 rtl:rotate-180" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
