import type { LocalizedText } from "@/lib/i18n/config";

const LOCALES = ["en", "nl", "de", "fr", "ru"] as const;

/** Reads `${name}.${locale}` fields posted by the admin <Localized> input. Returns null when English is empty. */
export function readLocalized(form: FormData, name: string, max = 20000): LocalizedText | null {
  const out: Record<string, string> = {};
  for (const l of LOCALES) {
    const v = String(form.get(`${name}.${l}`) ?? "").trim().slice(0, max);
    if (v) out[l] = v;
  }
  if (!out.en) {
    // Fall back to the first language filled in, so content is never lost.
    const first = LOCALES.find((l) => out[l]);
    if (!first) return null;
    out.en = out[first];
  }
  return out as LocalizedText;
}

export function slugify(s: string) {
  return s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);
}

/** "24,95" / "24.95" / "€ 1 024,95" → cents; null when not a valid amount. */
export function toCents(v: string): number | null {
  const t = v.replace(/[€\s]/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  return Math.round(Number(t) * 100);
}

export const fromCents = (c: number | null | undefined) => (c == null ? "" : (c / 100).toFixed(2));
