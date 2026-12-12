import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { Order } from "@/lib/db/schema";
import type { Locale } from "@/lib/i18n/config";
import { intlLocale } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";
import { StatusPill } from "@/components/order/OrderDetail";

export function OrderList({ orders, locale, counts }: { orders: Order[]; locale: Locale; counts: Map<number, number> }) {
  const { d, money, href, plural } = getI18n(locale);
  const date = new Intl.DateTimeFormat(intlLocale[locale], { dateStyle: "medium" });
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-[10px] border border-line bg-paper">
      {orders.map((o) => (
        <li key={o.id}>
          <Link href={href(`/account/orders/${o.number}`)} className="group grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-2 px-5 py-4 transition-colors hover:bg-sand/40 sm:grid-cols-[10rem_1fr_auto_auto_auto] sm:px-6">
            <span className="font-mono text-sm">{o.number}</span>
            <span className="order-last col-span-2 text-sm text-ink-mute sm:order-none sm:col-span-1">
              {date.format(o.createdAt)} · {plural(counts.get(o.id) ?? 0, d.cart.items, { n: counts.get(o.id) ?? 0 })}
            </span>
            <span className="hidden sm:block"><StatusPill status={o.status} locale={locale} /></span>
            <span className="text-right font-medium tabular">{money(o.total)}</span>
            <ChevronRight className="hidden h-4 w-4 text-ink-mute transition-transform group-hover:translate-x-0.5 sm:block" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
