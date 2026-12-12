"use client";
import * as Dialog from "@radix-ui/react-dialog";
import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ShoppingBag, X } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { useCart, useUI, useHydrated } from "@/lib/store/client";
import { useCartQuote } from "@/lib/store/useCartQuote";
import { ButtonLink } from "@/components/ui/Button";
import { CartLineItem } from "./CartLineItem";
import { FreeShippingMeter } from "./FreeShippingMeter";
import { site } from "@/config/site";
import { includedVat } from "@/lib/commerce/shipping";

export function CartDrawer() {
  const { d, fmt, money, plural, href, locale } = useI18n();
  const open = useUI((s) => s.cartOpen);
  const setOpen = useUI((s) => s.setCartOpen);
  const lines = useCart((s) => s.lines);
  const hydrated = useHydrated();
  const { quote, changed } = useCartQuote(locale, open);
  const count = lines.reduce((a, l) => a + l.qty, 0);
  const subtotal = lines.reduce((a, l) => a + l.price * (l.maxStock > 0 ? l.qty : 0), 0);
  const savings = lines.reduce((a, l) => a + (l.compareAtPrice && l.compareAtPrice > l.price && l.maxStock > 0 ? (l.compareAtPrice - l.price) * l.qty : 0), 0);
  const blocked = lines.some((l) => l.maxStock <= 0);
  const close = () => setOpen(false);
  // Toasts would cover the drawer's checkout buttons.
  useEffect(() => {
    if (open) useUI.setState({ toasts: [] });
  }, [open]);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div className="fixed inset-0 z-[60] bg-court-950/45 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }} />
            </Dialog.Overlay>
            <Dialog.Content asChild forceMount aria-describedby={undefined}>
              <motion.aside
                className="fixed inset-y-0 right-0 z-[61] flex w-full max-w-[28rem] flex-col bg-chalk shadow-[-30px_0_80px_-40px_rgb(18_36_26/0.5)] focus:outline-none"
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              >
                <header className="flex items-center justify-between border-b border-line px-6 py-5">
                  <Dialog.Title className="flex items-baseline gap-3 text-lg font-medium">
                    {d.cart.title}
                    {hydrated && count > 0 && <span className="t-label text-ink-mute">{plural(count, d.cart.items, { n: count })}</span>}
                  </Dialog.Title>
                  <Dialog.Close className="-mr-2 inline-flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-sand" aria-label={d.common.close}>
                    <X className="h-5 w-5" strokeWidth={1.6} />
                  </Dialog.Close>
                </header>

                {hydrated && lines.length === 0 ? (
                  <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
                    <span className="relative mb-6 inline-flex h-20 w-20 items-center justify-center rounded-full bg-sand">
                      <ShoppingBag className="h-8 w-8 text-ink-soft" strokeWidth={1.3} />
                      <span className="absolute -right-1 top-1 h-5 w-5 rounded-full bg-optic" />
                    </span>
                    <p className="text-lg font-medium">{d.cart.empty}</p>
                    <p className="mt-2 max-w-xs text-sm text-ink-mute">{d.cart.emptyHint}</p>
                    <ButtonLink href={href("/shop")} onClick={close} className="mt-8" arrow>
                      {d.cart.continue}
                    </ButtonLink>
                  </div>
                ) : (
                  <>
                    <div className="flex-1 overflow-y-auto overscroll-contain px-6">
                      <div className="pt-5">
                        <FreeShippingMeter subtotal={subtotal} threshold={quote?.freeShippingThreshold ?? null} />
                        {(changed || blocked) && <p className="mt-3 rounded-[6px] bg-clay-soft px-4 py-2.5 text-[0.8125rem] text-clay-deep">{d.cart.unavailable}</p>}
                      </div>
                      <ul className="divide-y divide-line">
                        <AnimatePresence initial={false}>
                          {lines.map((l) => (
                            <CartLineItem key={l.variantId} line={l} onNavigate={close} size="sm" />
                          ))}
                        </AnimatePresence>
                      </ul>
                    </div>
                    <footer className="border-t border-line bg-paper px-6 pb-6 pt-5">
                      <dl className="space-y-1.5 text-sm">
                        {savings > 0 && (
                          <div className="flex justify-between text-clay">
                            <dt>{d.cart.savings}</dt>
                            <dd className="tabular">−{money(savings)}</dd>
                          </div>
                        )}
                        <div className="flex justify-between text-ink-soft">
                          <dt>{d.cart.shipping}</dt>
                          <dd>{quote?.freeShippingRemaining === 0 ? d.cart.free : quote?.shippingFrom != null ? fmt(d.cart.shippingFrom, { amount: money(quote.shippingFrom) }) : d.cart.shippingAtCheckout}</dd>
                        </div>
                        <div className="flex items-baseline justify-between pt-2 text-base font-medium">
                          <dt>{d.cart.subtotal}</dt>
                          <dd className="text-xl tabular">{money(subtotal)}</dd>
                        </div>
                        <p className="text-xs text-ink-mute">{fmt(d.cart.vatNote, { amount: money(includedVat(subtotal, site.vatRate)) })}</p>
                      </dl>
                      <div className="mt-5 grid grid-cols-[1fr_1.4fr] gap-2.5">
                        <ButtonLink href={href("/cart")} onClick={close} variant="outline">
                          {d.cart.viewCart}
                        </ButtonLink>
                        <ButtonLink href={href("/checkout")} onClick={close} arrow aria-disabled={blocked || undefined} className={blocked ? "pointer-events-none opacity-50" : undefined}>
                          {d.cart.checkout}
                        </ButtonLink>
                      </div>
                    </footer>
                  </>
                )}
              </motion.aside>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
