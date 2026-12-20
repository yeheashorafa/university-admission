"use client";

import { useTranslations } from "next-intl";
import { setNetworkErrorMessage } from "@/lib/api/network-error-message";

export function NetworkErrorMessage() {
  const t = useTranslations("errors");
  // Set while rendering: the first queries may fail before an effect of this component runs.
  if (typeof window !== "undefined") setNetworkErrorMessage(t("network"));
  return null;
}
