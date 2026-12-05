"use client";

import { useLocale } from "next-intl";
import { useSearchParams } from "next/navigation";
import { withLocale } from "@/constants/routes";
import { usePathname } from "@/i18n/navigation";
import { getNextLocale } from "@/lib/locale";

export function LanguageToggle() {
  const locale = useLocale();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const nextLocale = getNextLocale(locale);

  const nextPathname = withLocale(nextLocale, pathname);
  const queryString = searchParams.toString();
  const href = queryString ? `${nextPathname}?${queryString}` : nextPathname;

  return (
    // Load the locale's document so its HTML direction and theme script initialize together.
    <a
      href={href}
      hrefLang={nextLocale}
      className="inline-flex h-10 min-w-10 items-center justify-center rounded-lg border border-border bg-card px-3 text-sm font-bold uppercase text-primary transition hover:bg-muted"
      aria-label="Change language"
    >
      {nextLocale.toUpperCase()}
    </a>
  );
}
