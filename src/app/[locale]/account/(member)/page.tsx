import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Heart, MapPin, Package } from "lucide-react";
import { resolveLocale, getI18n } from "@/lib/i18n/server";
import { requireAccountUser } from "@/lib/auth/session";
import { ordersForUser } from "@/lib/commerce/orders";
import { defaultAddress, itemCounts, wishlistCount } from "@/lib/account";
import { OrderList } from "@/components/account/OrderList";
import { ButtonLink } from "@/components/ui/Button";

export async function generateMetadata({ params }: PageProps<"/[locale]/account">): Promise<Metadata> {
  const { d } = getI18n(await resolveLocale(params));
  return { title: d.account.title, robots: { index: false } };
}

export default async function AccountPage({ params }: PageProps<"/[locale]/account">) {
  const locale = await resolveLocale(params);
  const { d, href } = getI18n(locale);
  const user = await requireAccountUser(locale, "/account");
  const orders = await ordersForUser(user.id);
  const recent = orders.slice(0, 3);
  const address = await defaultAddress(user.id);
  const tiles = [
    { href: href("/account/orders"), icon: Package, label: d.account.orders, value: String(orders.length) },
    { href: href("/wishlist"), icon: Heart, label: d.wishlist.title, value: String(await wishlistCount(user.id)) },
    { href: href("/account/profile"), icon: MapPin, label: d.account.address, value: address ? `${address.city}, ${address.country}` : "—" },
  ];
  return (
    <div className="space-y-12">
      <ul className="grid gap-3 sm:grid-cols-3">
        {tiles.map((t) => (
          <li key={t.href}>
            <Link href={t.href} className="group flex h-full flex-col justify-between gap-8 rounded-[10px] border border-line bg-paper p-5 transition-colors hover:border-ink">
              <span className="flex items-center justify-between">
                <t.icon className="h-5 w-5 text-court-600" strokeWidth={1.5} />
                <ArrowRight className="h-4 w-4 text-ink-mute transition-transform group-hover:translate-x-0.5" />
              </span>
              <span>
                <span className="block truncate text-2xl font-medium tabular">{t.value}</span>
                <span className="mt-1 block text-sm text-ink-mute">{t.label}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <section>
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-2xl font-medium">{d.account.recentOrders}</h2>
          {orders.length > 3 && <Link href={href("/account/orders")} className="text-sm underline underline-offset-4">{d.account.viewAll}</Link>}
        </div>
        <div className="mt-5">
          {recent.length ? (
            <OrderList orders={recent} locale={locale} counts={await itemCounts(recent.map((o) => o.id))} />
          ) : (
            <div className="rounded-[10px] border border-dashed border-line-strong p-10 text-center">
              <p className="text-ink-soft">{d.account.noOrders}</p>
              <ButtonLink href={href("/shop")} className="mt-6" arrow>{d.cart.continue}</ButtonLink>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
