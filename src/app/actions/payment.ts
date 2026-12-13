"use server";
import { redirect } from "next/navigation";
import { getOrderByNumber, markOrderPaid, markPaymentFailed, getOrderItems } from "@/lib/commerce/orders";
import { demoPaymentsAllowed, startPayment } from "@/lib/payments";
import { isLocale } from "@/lib/i18n/config";
import { lp } from "@/lib/i18n/paths";

/** Demo provider only: simulate the payment outcome. Refused whenever a real provider is active. */
export async function completeDemoPayment(form: FormData) {
  const number = String(form.get("number") ?? "");
  const token = String(form.get("token") ?? "");
  const outcome = form.get("outcome") === "approve" ? "approve" : "decline";
  const order = await getOrderByNumber(number);
  if (!order || order.accessToken !== token || order.paymentProvider !== "demo" || !demoPaymentsAllowed()) throw new Error("Not allowed");
  if (order.paymentStatus !== "paid") {
    if (outcome === "approve") await markOrderPaid(order.id, `DEMO-${Date.now().toString(36).toUpperCase()}`, "demo");
    else await markPaymentFailed(order.id, "Payment declined (demo simulation)");
  }
  const locale = isLocale(order.locale) ? order.locale : "en";
  redirect(`${lp(locale, `/order/${order.number}`)}?t=${order.accessToken}`);
}

/** Restart payment for an unpaid order (e.g. after a declined card). */
export async function retryPayment(form: FormData) {
  const number = String(form.get("number") ?? "");
  const token = String(form.get("token") ?? "");
  const order = await getOrderByNumber(number);
  if (!order || order.accessToken !== token || order.paymentStatus === "paid" || order.status !== "pending_payment") throw new Error("Not allowed");
  redirect(await startPayment(order, await getOrderItems(order.id)));
}
