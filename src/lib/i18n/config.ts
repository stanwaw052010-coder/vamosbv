/** Languages requested in the brief, in the client's order: NL / EN / DE / FR / RU. */
export const locales = ["nl", "en", "de", "fr", "ru"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

export const localeNames: Record<Locale, string> = {
  nl: "Nederlands",
  en: "English",
  de: "Deutsch",
  fr: "Français",
  ru: "Русский",
};

/** BCP-47 tags used for Intl formatting and hreflang. Prices are shown the Belgian way for NL/FR/DE. */
export const intlLocale: Record<Locale, string> = {
  nl: "nl-BE",
  en: "en-IE",
  de: "de-BE",
  fr: "fr-BE",
  ru: "ru-RU",
};

export type LocalizedText = { en: string } & Partial<Record<Locale, string>>;

export function isLocale(value: string | undefined | null): value is Locale {
  return !!value && (locales as readonly string[]).includes(value);
}

/** Pick the text for a locale, falling back to English. */
export function tr(text: LocalizedText | null | undefined, locale: Locale): string {
  if (!text) return "";
  return text[locale]?.trim() ? (text[locale] as string) : text.en;
}

/** True when the requested locale has its own translation (no fallback). */
export function hasTranslation(text: LocalizedText | null | undefined, locale: Locale) {
  return !!text?.[locale]?.trim();
}
