import type { Metadata } from "next";
import { resolveLocale, getI18n } from "@/lib/i18n/server";
import { requireAccountUser } from "@/lib/auth/session";
import { ordersForUser } from "@/lib/commerce/orders";
import { itemCounts } from "@/lib/account";
import { OrderList } from "@/components/account/OrderList";
import { ButtonLink } from "@/components/ui/Button";

export async function generateMetadata({ params }: PageProps<"/[locale]/account/orders">): Promise<Metadata> {
  const { d } = getI18n(await resolveLocale(params));
  return { title: d.account.orders, robots: { index: false } };
}

export default async function OrdersPage({ params }: PageProps<"/[locale]/account/orders">) {
  const locale = await resolveLocale(params);
  const { d, href } = getI18n(locale);
  const user = await requireAccountUser(locale, "/account/orders");
  const orders = await ordersForUser(user.id);
  return (
    <section>
      <h2 className="text-2xl font-medium">{d.account.orders}</h2>
      <div className="mt-5">
        {orders.length ? (
          <OrderList orders={orders} locale={locale} counts={await itemCounts(orders.map((o) => o.id))} />
        ) : (
          <div className="rounded-[10px] border border-dashed border-line-strong p-10 text-center">
            <p className="text-ink-soft">{d.account.noOrders}</p>
            <ButtonLink href={href("/shop")} className="mt-6" arrow>{d.cart.continue}</ButtonLink>
          </div>
        )}
      </div>
    </section>
  );
}
