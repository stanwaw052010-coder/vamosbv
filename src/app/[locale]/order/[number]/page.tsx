import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { resolveLocale, getI18n } from "@/lib/i18n/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getOrderEvents, getOrderItems, markOrderPaid, orderForViewer } from "@/lib/commerce/orders";
import { stripe } from "@/lib/payments/stripe";
import { retryPayment } from "@/app/actions/payment";
import { OrderDetail } from "@/components/order/OrderDetail";
import { ClearCart } from "@/components/order/ClearCart";
import { Button, ButtonLink } from "@/components/ui/Button";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function OrderPage({ params, searchParams }: PageProps<"/[locale]/order/[number]">) {
  const locale = await resolveLocale(params);
  const { number } = await params;
  const sp = await searchParams;
  const token = typeof sp.t === "string" ? sp.t : null;
  const user = await getCurrentUser();
  let order = await orderForViewer(number, token, user?.id ?? null);
  if (!order) notFound();
  const { d, fmt, href } = getI18n(locale);

  // Returning from Stripe before the webhook arrived: confirm directly with Stripe.
  const sessionId = typeof sp.session_id === "string" ? sp.session_id : null;
  if (order.paymentProvider === "stripe" && sessionId && order.paymentStatus !== "paid" && process.env.STRIPE_SECRET_KEY) {
    try {
      const session = await stripe().checkout.sessions.retrieve(sessionId);
      if (session.metadata?.orderId === String(order.id) && session.payment_status === "paid") {
        await markOrderPaid(order.id, String(session.payment_intent ?? session.id), "stripe");
        order = (await orderForViewer(number, token, user?.id ?? null))!;
      }
    } catch (e) {
      console.error("[order] stripe session check failed", e);
    }
  }

  const paid = order.paymentStatus === "paid";
  // Taken without online payment: the order is placed and the shop arranges payment, so nothing to retry.
  const received = !paid && order.paymentProvider === "manual" && order.status === "pending_payment";
  const failed = !received && (order.paymentStatus === "failed" || sp.cancelled === "1");
  const canRetry = !paid && !received && order.status === "pending_payment" && !!token;
  const first = order.customerName.split(" ")[0];
  const Icon = paid || received ? CheckCircle2 : failed ? XCircle : Clock;
  const title = paid ? fmt(d.order.thanks, { name: first }) : received ? d.order.received : failed ? d.order.failed : d.order.awaiting;
  const lead = paid ? `${d.order.confirmed} ${fmt(d.order.emailSent, { email: order.email })}` : received ? fmt(d.order.receivedText, { email: order.email }) : failed ? d.order.failedText : d.order.awaiting;

  return (
    <div className="pb-24">
      {(paid || received) && <ClearCart orderNumber={order.number} />}
      <header className="container-x pb-12 pt-12 sm:pt-16">
        <span className={`inline-flex h-14 w-14 items-center justify-center rounded-full ${paid || received ? "bg-court-900 text-optic" : failed ? "bg-clay-soft text-clay" : "bg-optic-soft text-court-800"}`}>
          <Icon className="h-7 w-7" strokeWidth={1.6} />
        </span>
        <p className="t-eyebrow mt-8 text-court-600">{d.order.number} {order.number}</p>
        <h1 className="t-display mt-3 text-[clamp(2.4rem,6vw,4.75rem)]">{title}</h1>
        {lead !== title && <p className="mt-4 max-w-xl text-lg text-ink-soft">{lead}</p>}
        <div className="mt-8 flex flex-wrap gap-3">
          {canRetry && (
            <form action={retryPayment}>
              <input type="hidden" name="number" value={order.number} />
              <input type="hidden" name="token" value={token!} />
              <Button type="submit" arrow>{d.order.retry}</Button>
            </form>
          )}
          <ButtonLink href={href("/shop")} variant={canRetry ? "outline" : "primary"} arrow={!canRetry}>{d.order.continue}</ButtonLink>
          {user && <ButtonLink href={href("/account/orders")} variant="outline">{d.order.viewAccount}</ButtonLink>}
        </div>
      </header>
      <div className="container-x">
        <OrderDetail order={order} items={await getOrderItems(order.id)} events={await getOrderEvents(order.id)} locale={locale} />
      </div>
    </div>
  );
}
