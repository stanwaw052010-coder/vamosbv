import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { FlaskConical, ShieldAlert } from "lucide-react";
import { resolveLocale, getI18n } from "@/lib/i18n/server";
import { getOrderByNumber } from "@/lib/commerce/orders";
import { demoPaymentsAllowed } from "@/lib/payments";
import { completeDemoPayment } from "@/app/actions/payment";
import { Button } from "@/components/ui/Button";

export const metadata: Metadata = { robots: { index: false } };

/** Test payment page for the demo provider — never shown when a real provider is configured. */
export default async function DemoPayPage({ params, searchParams }: PageProps<"/[locale]/checkout/pay/[number]">) {
  const locale = await resolveLocale(params);
  const { number } = await params;
  const t = (await searchParams).t;
  const token = typeof t === "string" ? t : "";
  const order = await getOrderByNumber(number);
  if (!order || order.accessToken !== token || order.paymentProvider !== "demo" || !demoPaymentsAllowed()) notFound();
  const { d, money, href } = getI18n(locale);
  if (order.paymentStatus === "paid") redirect(`${href(`/order/${order.number}`)}?t=${token}`);

  return (
    <section className="container-x flex justify-center py-16 sm:py-24">
      <div className="w-full max-w-lg overflow-hidden rounded-[14px] border border-line bg-paper shadow-[0_30px_80px_-40px_rgb(18_36_26/0.45)]">
        <div className="flex items-center gap-3 bg-[repeating-linear-gradient(135deg,#c2d14b_0_14px,#aebf37_14px_28px)] px-6 py-3 text-sm font-semibold text-court-950">
          <FlaskConical className="h-4 w-4" /> TEST MODE · {d.payment.demoTitle}
        </div>
        <div className="p-7 sm:p-9">
          <h1 className="t-heading text-3xl">{d.payment.demoTitle}</h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">{d.payment.demoText}</p>
          <dl className="mt-7 divide-y divide-line border-y border-line text-sm">
            <div className="flex justify-between py-3"><dt className="text-ink-mute">{d.payment.order}</dt><dd className="font-mono">{order.number}</dd></div>
            <div className="flex justify-between py-3"><dt className="text-ink-mute">{d.payment.method}</dt><dd>{order.paymentMethod === "wallet" ? d.checkout.paymentWallet : d.checkout.paymentCard}</dd></div>
            <div className="flex justify-between py-3 text-base"><dt className="text-ink-mute">{d.payment.amount}</dt><dd className="font-medium tabular">{money(order.total)}</dd></div>
          </dl>
          <form action={completeDemoPayment} className="mt-8 grid gap-3">
            <input type="hidden" name="number" value={order.number} />
            <input type="hidden" name="token" value={token} />
            <Button type="submit" name="outcome" value="approve" size="lg">{d.payment.approve}</Button>
            <Button type="submit" name="outcome" value="decline" variant="outline" size="lg">{d.payment.decline}</Button>
          </form>
          <p className="mt-6 flex items-start gap-2 text-xs text-ink-mute"><ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />{d.checkout.testMode}</p>
        </div>
      </div>
    </section>
  );
}
