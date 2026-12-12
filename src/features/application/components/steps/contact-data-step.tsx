"use client";

import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { useMemo } from "react";
import { routes, withLocale } from "@/constants/routes";
import type { ContactData } from "../../types/application-form.types";
import {
  governorates,
  citiesByGovernorate,
  neighborhoodsByCity,
  getOptionName,
} from "../../data/palestine-addresses.data";

type ContactDataStepProps = {
  data: ContactData;
  onChange: (updated: Partial<ContactData>) => void;
};

export function ContactDataStep({ data, onChange }: ContactDataStepProps) {
  const locale = useLocale();
  const t = useTranslations("application");
  const profileT = useTranslations("profile");

  const availableCities = useMemo(() => {
    if (!data.governorate) return [];
    return citiesByGovernorate[data.governorate] || [];
  }, [data.governorate]);

  const availableNeighborhoods = useMemo(() => {
    if (!data.city) return [];
    return neighborhoodsByCity[data.city] || [];
  }, [data.city]);

  return (
    <div className="space-y-8">
      <div>
        <h3 className="text-xl font-bold text-foreground">
          {t("steps.contactData.heading", { number: 5 })}
        </h3>
        <p className="text-sm text-muted-foreground mt-1">
          {t("steps.contactData.description")}
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="space-y-2">
          <label className="text-sm font-bold text-foreground block">
            {profileT("governorate")} *
          </label>
          <select
            value={data.governorate}
            onChange={(e) => {
              const nextGov = e.target.value;
              onChange({
                governorate: nextGov,
                city: "",
                neighborhood: "",
              });
            }}
            className="w-full h-11 rounded-xl border border-input bg-card px-3 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none"
          >
            <option value="">{profileT("selectGovernorate")}</option>
            {governorates.map((g) => (
              <option
                key={g.id}
                value={g.id}
              >
                {getOptionName(g, locale)}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-bold text-foreground block">
            {t("steps.contactData.cityLabel")}
          </label>
          <select
            value={data.city}
            disabled={!data.governorate}
            onChange={(e) => {
              const nextCity = e.target.value;
              onChange({
                city: nextCity,
                neighborhood: "",
              });
            }}
            className="w-full h-11 rounded-xl border border-input bg-card px-3 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none disabled:opacity-50 disabled:bg-muted"
          >
            <option value="">{t("steps.contactData.selectCity")}</option>
            {availableCities.map((c) => (
              <option
                key={c.id}
                value={c.id}
              >
                {getOptionName(c, locale)}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-bold text-foreground block">
            {t("steps.contactData.neighborhoodLabel")}
          </label>
          <select
            value={data.neighborhood}
            disabled={!data.city}
            onChange={(e) => onChange({ neighborhood: e.target.value })}
            className="w-full h-11 rounded-xl border border-input bg-card px-3 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none disabled:opacity-50 disabled:bg-muted"
          >
            <option value="">
              {t("steps.contactData.selectNeighborhood")}
            </option>
            {availableNeighborhoods.map((n) => (
              <option
                key={n.id}
                value={n.id}
              >
                {getOptionName(n, locale)}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-bold text-foreground block">
            {t("steps.contactData.streetLabel")}
          </label>
          <input
            type="text"
            value={data.street}
            onChange={(e) => onChange({ street: e.target.value })}
            className="w-full h-11 rounded-xl border border-input bg-card px-3 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none"
            placeholder={t("steps.contactData.streetPlaceholder")}
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-bold text-foreground block">
            {profileT("emailAddress")} *
          </label>
          <input
            type="email"
            value={data.email}
            readOnly
            disabled
            aria-readonly="true"
            className="w-full h-11 rounded-xl border border-input bg-muted px-3 text-sm text-muted-foreground cursor-not-allowed outline-none"
            placeholder="student@example.com"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-bold text-foreground block">
            {t("steps.contactData.landlineLabel")}
          </label>
          <input
            type="text"
            value={data.phone}
            onChange={(e) =>
              onChange({ phone: e.target.value.replace(/\D/g, "") })
            }
            className="w-full h-11 rounded-xl border border-input bg-card px-3 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none"
            placeholder="0828XXXXX"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-bold text-foreground block">
            {t("steps.contactData.mobileLabel")}
          </label>
          <input
            type="text"
            value={data.mobile}
            readOnly
            disabled
            aria-readonly="true"
            className="w-full h-11 rounded-xl border border-input bg-muted px-3 text-sm text-muted-foreground cursor-not-allowed outline-none"
            placeholder="059XXXXXXX"
          />
        </div>

        <p className="text-xs text-muted-foreground sm:col-span-2" data-testid="account-fields-note">
          {t("steps.contactData.accountFieldsNote")}{" "}
          <Link href={withLocale(locale, routes.profile)} className="font-bold text-primary hover:underline">
            {t("steps.contactData.profileLink")}
          </Link>
        </p>
      </div>
    </div>
  );
}
