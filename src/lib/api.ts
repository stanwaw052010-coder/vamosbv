import { defaultLocale, isLocale, type Locale } from "@/lib/i18n/config";

export const localeOr = (v: unknown): Locale => (typeof v === "string" && isLocale(v) ? v : defaultLocale);

export const noStore = { "cache-control": "no-store" };

/** Light same-origin check for state-changing JSON endpoints (cookies are SameSite=Lax as well). */
export function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === new URL(req.url).host || origin === process.env.NEXT_PUBLIC_SITE_URL;
  } catch {
    return false;
  }
}
