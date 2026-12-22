import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import { APP_TIME_ZONE } from "@/lib/datetime";
import { AREA_MESSAGES, SHARED_MESSAGES, type MessageArea } from "@/i18n/message-scopes";
import { pickMessages } from "@/i18n/pick-messages";

/**
 * Sends the browser only the messages one page area reads, on top of the shared groups.
 * A nested provider replaces the messages of the one above it, so the shared groups are repeated here.
 */
export async function ScopedMessages({
  area,
  children,
}: {
  area: MessageArea;
  children: React.ReactNode;
}) {
  const [locale, messages] = await Promise.all([getLocale(), getMessages()]);

  return (
    <NextIntlClientProvider
      locale={locale}
      messages={pickMessages(messages, [...SHARED_MESSAGES, ...AREA_MESSAGES[area]])}
      timeZone={APP_TIME_ZONE}
    >
      {children}
    </NextIntlClientProvider>
  );
}
