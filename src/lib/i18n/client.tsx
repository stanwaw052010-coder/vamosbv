"use client";
import { createContext, useContext, useMemo } from "react";
import type { Locale } from "./config";
import type { Dictionary } from "./dictionaries/en";
import { fmt, plural, money, type Plural } from "./format";
import { lp } from "./paths";

type Ctx = { locale: Locale; d: Dictionary };
const I18nContext = createContext<Ctx | null>(null);

export function I18nProvider({ locale, dictionary, children }: { locale: Locale; dictionary: Dictionary; children: React.ReactNode }) {
  const value = useMemo(() => ({ locale, d: dictionary }), [locale, dictionary]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  const { locale, d } = ctx;
  return {
    locale,
    d,
    fmt,
    plural: (n: number, forms: Plural, vars?: Record<string, string | number>) => plural(locale, n, forms, vars),
    money: (cents: number) => money(cents, locale),
    href: (path: string) => lp(locale, path),
  };
}
