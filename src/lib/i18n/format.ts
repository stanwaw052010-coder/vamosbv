import { intlLocale, type Locale } from "./config";

export type Plural = { zero?: string; one: string; two?: string; few?: string; many?: string; other: string };

/** Replace {placeholders} in a string. */
export function fmt(template: string, vars: Record<string, string | number> = {}): string {
  return template.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`));
}

/** Pick the plural form for n using CLDR rules (handles Russian one/few/many). */
export function plural(locale: Locale, n: number, forms: Plural, vars: Record<string, string | number> = {}): string {
  const rule = new Intl.PluralRules(intlLocale[locale]).select(n) as keyof Plural;
  const template = forms[rule] ?? forms.other;
  return fmt(template, { n, ...vars });
}

const moneyCache = new Map<string, Intl.NumberFormat>();
/** Format euro cents for the given locale. */
export function money(cents: number, locale: Locale, opts: { compact?: boolean } = {}): string {
  const key = `${locale}-${opts.compact ? "c" : "f"}`;
  let f = moneyCache.get(key);
  if (!f) {
    f = new Intl.NumberFormat(intlLocale[locale], {
      style: "currency",
      currency: "EUR",
      minimumFractionDigits: opts.compact ? 0 : 2,
      maximumFractionDigits: 2,
    });
    moneyCache.set(key, f);
  }
  return f.format(cents / 100);
}

export function formatDate(date: Date | number, locale: Locale, style: "short" | "long" = "long"): string {
  return new Intl.DateTimeFormat(intlLocale[locale], style === "long" ? { day: "numeric", month: "long", year: "numeric" } : { day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
}

export function formatDateTime(date: Date | number, locale: Locale): string {
  return new Intl.DateTimeFormat(intlLocale[locale], { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(date);
}
