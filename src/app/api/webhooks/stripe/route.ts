import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { stripe } from "@/lib/payments/stripe";
import { markOrderPaid, markPaymentFailed } from "@/lib/commerce/orders";

/** Stripe webhook: the source of truth for payment confirmation. Signature is always verified. */
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !process.env.STRIPE_SECRET_KEY) return NextResponse.json({ error: "not configured" }, { status: 501 });
  const sig = req.headers.get("stripe-signature");
  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(await req.text(), sig ?? "", secret);
  } catch {
    return NextResponse.json({ error: "bad signature" }, { status: 400 });
  }
  const session = event.data.object as Stripe.Checkout.Session;
  const orderId = Number(session.metadata?.orderId);
  if (!orderId) return NextResponse.json({ received: true });
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
      if (session.payment_status === "paid") await markOrderPaid(orderId, String(session.payment_intent ?? session.id), "stripe");
      break;
    case "checkout.session.async_payment_failed":
      await markPaymentFailed(orderId, "Оплата не прошла (Stripe)");
      break;
    case "checkout.session.expired":
      await markPaymentFailed(orderId, "Время на оплату истекло (Stripe)");
      break;
  }
  return NextResponse.json({ received: true });
}
