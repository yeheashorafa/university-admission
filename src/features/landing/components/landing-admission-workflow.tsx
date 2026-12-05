"use client";

import { useTranslations } from "next-intl";
import {
  FileText,
  Sparkles,
  UserCheck,
  IdCard,
  CheckCircle2,
  GitCommit,
} from "lucide-react";

export function LandingAdmissionWorkflow() {
  const messagesT = useTranslations();

  const steps = [
    {
      num: "01",
      title: messagesT("landing.landingAdmissionWorkflow.text1"),
      desc: messagesT("landing.landingAdmissionWorkflow.text2"),
      icon: FileText,
      tag: messagesT("landing.landingAdmissionWorkflow.text3"),
      color: "bg-[#76BC21]/15 text-[#76BC21] border-[#76BC21]/30",
    },
    {
      num: "02",
      title: messagesT("landing.landingAdmissionWorkflow.text4"),
      desc: messagesT("landing.landingAdmissionWorkflow.text5"),
      icon: Sparkles,
      tag: messagesT("landing.landingAdmissionWorkflow.text6"),
      color: "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/30",
    },
    {
      num: "03",
      title: messagesT("landing.landingAdmissionWorkflow.text7"),
      desc: messagesT("landing.landingAdmissionWorkflow.text8"),
      icon: UserCheck,
      tag: messagesT("landing.landingAdmissionWorkflow.text9"),
      color: "bg-[#0396E9]/10 text-[#0396E9] border-[#0396E9]/30",
    },
    {
      num: "04",
      title: messagesT("landing.landingAdmissionWorkflow.text10"),
      desc: messagesT("landing.landingAdmissionWorkflow.text11"),
      icon: IdCard,
      tag: messagesT("landing.landingAdmissionWorkflow.text12"),
      color: "bg-[#76BC21]/15 text-[#76BC21] border-[#76BC21]/30",
    },
    {
      num: "05",
      title: messagesT("landing.landingAdmissionWorkflow.text13"),
      desc: messagesT("landing.landingAdmissionWorkflow.text14"),
      icon: CheckCircle2,
      tag: messagesT("landing.landingAdmissionWorkflow.text15"),
      color: "bg-[#76BC21]/15 text-[#76BC21] border-[#76BC21]/30",
    },
  ];

  return (
    <section className="space-y-8 rounded-3xl border border-border bg-gradient-to-b from-card to-muted/40 p-6 md:p-10 shadow-sm">
      {/* Header */}
      <div className="text-center space-y-3 max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-2 rounded-full bg-[#76BC21]/10 px-4 py-1 text-xs font-black text-[#76BC21]">
          <GitCommit className="size-4" />
          <span>{messagesT("landing.landingAdmissionWorkflow.span1")}</span>
        </div>
        <h2 className="text-2xl md:text-3xl font-extrabold text-[#12360b] dark:text-[#8bd63a]">
          {messagesT("landing.landingAdmissionWorkflow.h21")}
        </h2>
        <p className="text-xs md:text-sm text-muted-foreground leading-relaxed">
          {messagesT("landing.landingAdmissionWorkflow.p1")}
        </p>
      </div>

      {/* Timeline Steps Grid Layout */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 pt-4">
        {steps.map((step, idx) => {
          const Icon = step.icon;

          return (
            <div
              key={idx}
              className="relative flex flex-col justify-between rounded-2xl border border-border bg-card p-6 shadow-2xs hover:border-[#76BC21]/40 hover:shadow-md transition duration-200"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex size-12 items-center justify-center rounded-2xl bg-[#76BC21]/10 text-[#76BC21]">
                    <Icon className="size-6" />
                  </div>
                  <span className="font-mono text-xl font-black text-muted-foreground/30">
                    {step.num}
                  </span>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h3 className="text-base font-extrabold text-foreground leading-tight">
                      {step.title}
                    </h3>
                  </div>
                  <span
                    className={`inline-block my-1 px-2.5 py-0.5 rounded-full text-2xs font-extrabold border ${step.color}`}
                  >
                    {step.tag}
                  </span>
                  <p className="mt-1.5 text-xs text-muted-foreground leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
