import { NextResponse } from "next/server";
import { checkoutSchema } from "@/lib/commerce/checkout-schema";
import { createOrder, getOrderItems } from "@/lib/commerce/orders";
import { activeProvider, startPayment } from "@/lib/payments";
import { getCurrentUser } from "@/lib/auth/session";
import { noStore, sameOrigin } from "@/lib/api";

/** Creates the order (pending payment) from a validated checkout and returns the payment URL. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const parsed = checkoutSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid", fields: [...new Set(parsed.error.issues.map((i) => String(i.path[0])))] }, { status: 400 });
  const user = await getCurrentUser();
  const result = await createOrder(parsed.data, user?.id ?? null, activeProvider());
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 409 });
  try {
    const url = await startPayment(result.order, await getOrderItems(result.order.id));
    return NextResponse.json({ url, number: result.order.number }, { headers: noStore });
  } catch (e) {
    console.error("[checkout] payment start failed", e);
    return NextResponse.json({ error: "payment" }, { status: 502 });
  }
}
