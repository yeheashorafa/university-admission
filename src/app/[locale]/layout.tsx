import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { ibmPlexSansArabic, ibmPlexSansEnglish } from "@/lib/fonts";
import { routing } from "@/i18n/routing";
import { AppProviders } from "@/components/providers/app-providers";
import { NetworkErrorMessage } from "@/components/providers/network-error-message";
import { APP_TIME_ZONE } from "@/lib/datetime";
import { AREA_MESSAGES, SHARED_MESSAGES } from "@/i18n/message-scopes";
import { pickMessages } from "@/i18n/pick-messages";
import { cookies } from "next/headers";
import "../globals.css";

export const metadata: Metadata = {
  title: "University Admission",
  description: "University Admission System",
};

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;

  if (!routing.locales.includes(locale as (typeof routing.locales)[number])) {
    notFound();
  }

  setRequestLocale(locale);
  const isRTL = locale === "ar";
  // Only the groups every page needs: each page area adds its own through <ScopedMessages>.
  const messages = pickMessages(await getMessages({ locale }), [...SHARED_MESSAGES, ...AREA_MESSAGES.root]);
  const cookieStore = await cookies();
  const theme = cookieStore.get("app_theme")?.value;
  const isDark = theme === "dark";

  return (
    <html
      lang={locale}
      dir={isRTL ? "rtl" : "ltr"}
      className={`${ibmPlexSansArabic.variable} ${ibmPlexSansEnglish.variable} ${
        isDark ? "dark" : ""
      } h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col">
        <NextIntlClientProvider locale={locale} messages={messages} timeZone={APP_TIME_ZONE}>
          <NetworkErrorMessage />
          <AppProviders>{children}</AppProviders>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
