"use client";
import { AnimatePresence } from "motion/react";
import { Lock, ShoppingBag } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { useCart, useHydrated } from "@/lib/store/client";
import { useCartQuote } from "@/lib/store/useCartQuote";
import { includedVat } from "@/lib/commerce/shipping";
import { site } from "@/config/site";
import { ButtonLink } from "@/components/ui/Button";
import { CartLineItem } from "./CartLineItem";
import { FreeShippingMeter } from "./FreeShippingMeter";

/** `onlinePayment`: false while the store takes orders without online payment (no card logos then). */
export function CartView({ onlinePayment = true }: { onlinePayment?: boolean }) {
  const { d, fmt, money, href, locale, plural } = useI18n();
  const hydrated = useHydrated();
  const lines = useCart((s) => s.lines);
  const { quote, changed } = useCartQuote(locale);
  const available = lines.filter((l) => l.maxStock > 0);
  const subtotal = available.reduce((a, l) => a + l.price * l.qty, 0);
  const savings = available.reduce((a, l) => a + (l.compareAtPrice && l.compareAtPrice > l.price ? (l.compareAtPrice - l.price) * l.qty : 0), 0);
  const blocked = lines.some((l) => l.maxStock <= 0);
  const count = available.reduce((a, l) => a + l.qty, 0);

  if (!hydrated) return <div className="container-x h-80 animate-pulse rounded-[8px] bg-sand/60" />;
  if (!lines.length)
    return (
      <div className="container-x flex flex-col items-center py-24 text-center">
        <span className="relative inline-flex h-20 w-20 items-center justify-center rounded-full bg-sand">
          <ShoppingBag className="h-8 w-8 text-ink-soft" strokeWidth={1.3} />
          <span className="absolute -right-1 top-1 h-5 w-5 rounded-full bg-optic" />
        </span>
        <p className="mt-6 text-xl font-medium">{d.cart.empty}</p>
        <p className="mt-2 max-w-xs text-sm text-ink-mute">{d.cart.emptyHint}</p>
        <ButtonLink href={href("/shop")} className="mt-8" arrow>{d.cart.continue}</ButtonLink>
      </div>
    );

  return (
    <div className="container-x grid gap-12 pb-24 lg:grid-cols-12">
      <section className="lg:col-span-7">
        <p className="border-b border-line pb-4 text-sm text-ink-soft">{plural(count, d.cart.items, { n: count })}</p>
        {(changed || blocked) && <p className="mt-4 rounded-[6px] bg-clay-soft px-4 py-3 text-sm text-clay-deep">{d.cart.unavailable}</p>}
        <ul className="divide-y divide-line">
          <AnimatePresence initial={false}>
            {lines.map((l) => <CartLineItem key={l.variantId} line={l} />)}
          </AnimatePresence>
        </ul>
      </section>
      <aside className="lg:col-span-4 lg:col-start-9">
        <div className="sticky top-[calc(var(--header-h)+1.5rem)] space-y-4">
          <FreeShippingMeter subtotal={subtotal} threshold={quote?.freeShippingThreshold ?? null} />
          <div className="rounded-[10px] border border-line bg-paper p-6">
            <h2 className="text-lg font-medium">{d.checkout.summary}</h2>
            <dl className="mt-5 space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-ink-soft">{d.cart.subtotal}</dt><dd className="tabular">{money(subtotal + savings)}</dd></div>
              {savings > 0 && <div className="flex justify-between text-clay"><dt>{d.cart.savings}</dt><dd className="tabular">−{money(savings)}</dd></div>}
              <div className="flex justify-between"><dt className="text-ink-soft">{d.cart.shipping}</dt><dd>{quote?.freeShippingRemaining === 0 ? d.cart.free : quote?.shippingFrom != null ? fmt(d.cart.shippingFrom, { amount: money(quote.shippingFrom) }) : d.cart.shippingAtCheckout}</dd></div>
              <div className="flex items-baseline justify-between border-t border-line pt-3 text-base font-medium"><dt>{d.cart.total}</dt><dd className="text-2xl tabular">{money(subtotal)}</dd></div>
              <p className="text-xs text-ink-mute">{fmt(d.cart.vatNote, { amount: money(includedVat(subtotal, site.vatRate)) })}</p>
            </dl>
            <ButtonLink href={href("/checkout")} size="lg" className={`mt-6 w-full ${blocked ? "pointer-events-none opacity-50" : ""}`} aria-disabled={blocked || undefined} arrow>
              {d.cart.checkout}
            </ButtonLink>
            <p className="mt-4 flex items-center justify-center gap-2 text-xs text-ink-mute"><Lock className="h-3.5 w-3.5" />{d.checkout.secure}</p>
            {onlinePayment && (
              <ul className="mt-4 flex flex-wrap justify-center gap-1.5">
                {["Visa", "Mastercard", "Bancontact", "Apple Pay", "Google Pay"].map((p) => (
                  <li key={p} className="rounded-[4px] border border-line px-2 py-0.5 text-[0.6875rem] text-ink-mute">{p}</li>
                ))}
              </ul>
            )}
          </div>
          <ButtonLink href={href("/shop")} variant="ghost" className="w-full">{d.cart.continue}</ButtonLink>
        </div>
      </aside>
    </div>
  );
}
