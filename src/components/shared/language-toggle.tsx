"use client";

import { useLocale } from "next-intl";
import { useSearchParams } from "next/navigation";
import { withLocale } from "@/constants/routes";
import { usePathname } from "@/i18n/navigation";
import { getNextLocale } from "@/lib/locale";
import { getAccessToken } from "@/lib/api/auth-token";
import { saveLocale } from "@/services/auth.service";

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
      onClick={async (event) => {
        // A signed-in user's choice is saved in their account before the page reloads in the new language.
        if (!getAccessToken()) return;
        event.preventDefault();
        await saveLocale(nextLocale === "en" ? "en" : "ar").catch(() => undefined);
        window.location.assign(href);
      }}
    >
      {nextLocale.toUpperCase()}
    </a>
  );
}
