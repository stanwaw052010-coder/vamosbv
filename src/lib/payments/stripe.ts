import "server-only";
import Stripe from "stripe";
import type { Order, OrderItem } from "@/lib/db/schema";
import { site } from "@/config/site";
import { lp } from "@/lib/i18n/paths";
import { isLocale } from "@/lib/i18n/config";

let client: Stripe | null = null;
export function stripe() {
  if (!process.env.STRIPE_SECRET_KEY) throw new Error("STRIPE_SECRET_KEY is not set");
  client ??= new Stripe(process.env.STRIPE_SECRET_KEY);
  return client;
}

const stripeLocale = { nl: "nl", en: "en", de: "de", fr: "fr", ru: "ru" } as const;

/**
 * Stripe Checkout (hosted page): cards, Bancontact, Apple Pay and Google Pay are offered
 * automatically based on the methods enabled in the Stripe dashboard.
 */
export async function createStripeCheckout(order: Order, items: OrderItem[]) {
  const locale = isLocale(order.locale) ? order.locale : "en";
  const back = `${site.url}${lp(locale, `/order/${order.number}`)}?t=${order.accessToken}`;
  const session = await stripe().checkout.sessions.create({
    mode: "payment",
    customer_email: order.email,
    locale: stripeLocale[locale],
    client_reference_id: String(order.id),
    metadata: { orderId: String(order.id), orderNumber: order.number },
    payment_intent_data: { metadata: { orderId: String(order.id), orderNumber: order.number } },
    line_items: [
      ...items.map((i) => ({
        quantity: i.quantity,
        price_data: { currency: "eur", unit_amount: i.unitPrice, product_data: { name: i.optionLabel ? `${i.name} — ${i.optionLabel}` : i.name } },
      })),
      ...(order.shippingTotal > 0 ? [{ quantity: 1, price_data: { currency: "eur", unit_amount: order.shippingTotal, product_data: { name: order.shippingMethod } } }] : []),
    ],
    success_url: `${back}&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${back}&cancelled=1`,
    expires_at: Math.floor(Date.now() / 1000) + 60 * 60,
  });
  if (!session.url) throw new Error("Stripe did not return a checkout URL");
  return session.url;
}
