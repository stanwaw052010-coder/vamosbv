import "server-only";
import type { Order, OrderItem } from "@/lib/db/schema";
import { site } from "@/config/site";
import { lp } from "@/lib/i18n/paths";
import { isLocale } from "@/lib/i18n/config";
import { createStripeCheckout } from "./stripe";
import { ephemeralStorage } from "@/lib/storage";

/**
 * Payment layer. "stripe" is used only when PAYMENT_PROVIDER=stripe and a secret key is present;
 * otherwise the store runs the clearly labelled demo provider (no money is ever taken).
 */
export type ProviderId = "stripe" | "demo";

export function activeProvider(): ProviderId {
  // Orders in a self-resetting database can vanish, so real payments are never taken there (see lib/storage).
  if (ephemeralStorage) return "demo";
  return process.env.PAYMENT_PROVIDER === "stripe" && process.env.STRIPE_SECRET_KEY ? "stripe" : "demo";
}

export const demoPaymentsAllowed = () => activeProvider() === "demo" && (site.demoMode || process.env.NODE_ENV !== "production");

/** Returns the URL the customer is sent to in order to pay. */
export async function startPayment(order: Order, items: OrderItem[]): Promise<string> {
  const locale = isLocale(order.locale) ? order.locale : "en";
  if (order.paymentProvider === "stripe") return createStripeCheckout(order, items);
  return `${lp(locale, `/checkout/pay/${order.number}`)}?t=${order.accessToken}`;
}
