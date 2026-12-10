"use client";

import { useLocale, useTranslations } from "next-intl";
import { GraduationCap } from "lucide-react";
import type { ProgramViewModel } from "../../types";
import { getDegreeTranslationKey } from "../../utils/degree";

type ProgramDetailsHeroProps = {
  program: ProgramViewModel;
};

export function ProgramDetailsHero({ program }: ProgramDetailsHeroProps) {
  const locale = useLocale();
  const t = useTranslations("programsDetails");
  const tProgram = useTranslations("programsPage");
  const degreeKey = getDegreeTranslationKey(program.degree);
  const degreeLabel = degreeKey && tProgram.has(degreeKey) ? tProgram(degreeKey) : program.degree;

  return (
    <section className="relative overflow-hidden rounded-xl border border-border bg-card p-8 shadow-[0px_4px_20px_rgba(0,77,64,0.05)]">
      <div className="pointer-events-none absolute -end-20 -top-20 size-48 rounded-full bg-primary/5 blur-3xl" />

      <div className="relative z-10 max-w-4xl">
        {degreeLabel?.trim() && (
          <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2 text-sm font-bold text-primary">
            <GraduationCap className="size-5" />
            <span dir="auto">{t("degreeProgram", { degree: degreeLabel })}</span>
          </div>
        )}

        <h1 className="text-3xl font-bold leading-tight text-primary md:text-5xl">
          <span lang={locale} dir="auto">{program.name || t("nameUnavailable")}</span>
        </h1>

        {program.facultyName && (
          <p dir="auto" className="mt-4 text-lg font-medium text-secondary">
            {program.facultyName}
          </p>
        )}
      </div>
    </section>
  );
}
