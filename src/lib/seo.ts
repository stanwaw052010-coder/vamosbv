import type { Metadata } from "next";
import { locales, intlLocale, type Locale } from "@/lib/i18n/config";
import { lp } from "@/lib/i18n/paths";
import { site } from "@/config/site";

/** Canonical + hreflang alternates for a path that exists in every locale. */
export function alternates(locale: Locale, path = "/"): Metadata["alternates"] {
  const languages: Record<string, string> = {};
  for (const l of locales) languages[intlLocale[l]] = lp(l, path);
  languages["x-default"] = lp("en", path);
  return { canonical: lp(locale, path), languages };
}

export const absolute = (path: string) => new URL(path, site.url).toString();

/** Serialize JSON-LD safely inside a <script> tag. */
export function jsonLd(data: unknown) {
  return { __html: JSON.stringify(data).replace(/</g, "\\u003c") };
}
