import { NextResponse } from "next/server";
import { localeOr } from "@/lib/api";
import { lp } from "@/lib/i18n/paths";
import { clientIp, limit } from "@/lib/rate-limit";
import { confirmEmail } from "@/lib/auth/verify";

/** Target of the link in the confirmation email: confirms the address, then shows the localized result page. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const locale = localeOr(url.searchParams.get("locale"));
  const token = url.searchParams.get("token") ?? "";
  const status = limit(`verify:${await clientIp()}`, 30, 15 * 60_000) ? await confirmEmail(token) : "invalid";
  const res = NextResponse.redirect(new URL(`${lp(locale, "/account/verify")}?status=${status}`, url), 303);
  res.headers.set("Cache-Control", "no-store");
  res.headers.set("Referrer-Policy", "no-referrer");
  return res;
}
