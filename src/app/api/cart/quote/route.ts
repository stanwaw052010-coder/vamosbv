import { NextResponse } from "next/server";
import { z } from "zod";
import { priceCart } from "@/lib/commerce/cart";
import { shippingOptions } from "@/lib/commerce/shipping";
import { getSettings } from "@/lib/settings";
import { localeOr, noStore } from "@/lib/api";

const Body = z.object({
  locale: z.string().optional(),
  country: z.string().length(2).optional(),
  lines: z.array(z.object({ variantId: z.number().int().positive(), qty: z.number().int().min(0).max(99) })).max(100),
});

/** Server-side price check of the bag (+ shipping options when a destination country is given). */
export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const locale = localeOr(parsed.data.locale);
  const quote = await priceCart(locale, parsed.data.lines);
  const shipping = parsed.data.country ? shippingOptions((await getSettings()).shipping, parsed.data.country, quote.subtotal, locale) : null;
  return NextResponse.json({ ...quote, shipping }, { headers: noStore });
}
