import "server-only";
import { notFound } from "next/navigation";
import { isLocale, type Locale } from "./config";
import { getDictionary } from "./dictionaries";
import { fmt, plural, money, type Plural } from "./format";
import { lp } from "./paths";

/** Resolve the locale param of a route or 404. */
export async function resolveLocale(params: Promise<{ locale: string }>): Promise<Locale> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return locale;
}

export function getI18n(locale: Locale) {
  const d = getDictionary(locale);
  return {
    locale,
    d,
    fmt,
    plural: (n: number, forms: Plural, vars?: Record<string, string | number>) => plural(locale, n, forms, vars),
    money: (cents: number) => money(cents, locale),
    href: (path: string) => lp(locale, path),
  };
}
