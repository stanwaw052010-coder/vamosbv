import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { resolveLocale, getI18n } from "@/lib/i18n/server";
import { requireAccountUser } from "@/lib/auth/session";
import { getOrderEvents, getOrderItems, orderForViewer } from "@/lib/commerce/orders";
import { OrderDetail, StatusPill } from "@/components/order/OrderDetail";

export const metadata: Metadata = { robots: { index: false } };

export default async function AccountOrderPage({ params }: PageProps<"/[locale]/account/orders/[number]">) {
  const locale = await resolveLocale(params);
  const { number } = await params;
  const { d, href } = getI18n(locale);
  const user = await requireAccountUser(locale, `/account/orders/${number}`);
  const order = await orderForViewer(number, null, user.id);
  if (!order) notFound();
  return (
    <section>
      <Link href={href("/account/orders")} className="inline-flex items-center gap-2 text-sm text-ink-soft hover:text-ink">
        <ArrowLeft className="h-4 w-4" />
        {d.account.backToOrders}
      </Link>
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <h2 className="font-mono text-2xl">{order.number}</h2>
        <StatusPill status={order.status} locale={locale} />
      </div>
      <div className="mt-8">
        <OrderDetail order={order} items={await getOrderItems(order.id)} events={await getOrderEvents(order.id)} locale={locale} />
      </div>
    </section>
  );
}
