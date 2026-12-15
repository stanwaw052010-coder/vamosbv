import "server-only";
import type { Order, OrderItem } from "@/lib/db/schema";
import { site } from "@/config/site";
import { lp } from "@/lib/i18n/paths";
import { isLocale } from "@/lib/i18n/config";
import { createStripeCheckout } from "./stripe";
import { ephemeralStorage } from "@/lib/storage";

/**
 * Payment layer.
 * - "stripe": card payment online; only when PAYMENT_PROVIDER=stripe and a secret key is present.
 * - "manual": the live store without online payment. The order is taken as "awaiting payment", the shop
 *   arranges payment with the customer and marks it in the admin (that is when stock is taken).
 * - "demo": a test page where the developer picks "paid" or "declined". Never on a live store: only in
 *   development, and on previews whose database resets itself (orders there can vanish anyway).
 */
export type ProviderId = "stripe" | "manual" | "demo";

export function activeProvider(): ProviderId {
  if (ephemeralStorage) return "demo";
  if (process.env.PAYMENT_PROVIDER === "stripe" && process.env.STRIPE_SECRET_KEY) return "stripe";
  return process.env.NODE_ENV !== "production" && process.env.PAYMENT_PROVIDER !== "manual" ? "demo" : "manual";
}

export const demoPaymentsAllowed = () => activeProvider() === "demo" && (site.demoMode || process.env.NODE_ENV !== "production");

/** Returns the URL the customer goes to after placing the order: the payment page, or the order page when payment is arranged by the shop. */
export async function startPayment(order: Order, items: OrderItem[]): Promise<string> {
  const locale = isLocale(order.locale) ? order.locale : "en";
  if (order.paymentProvider === "stripe") return createStripeCheckout(order, items);
  if (order.paymentProvider === "manual") return `${lp(locale, `/order/${order.number}`)}?t=${order.accessToken}`;
  return `${lp(locale, `/checkout/pay/${order.number}`)}?t=${order.accessToken}`;
}
