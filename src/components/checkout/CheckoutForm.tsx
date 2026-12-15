"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronDown, CreditCard, Lock, MapPin, Smartphone, Truck, Zap } from "lucide-react";
import type { CartQuote } from "@/lib/commerce/cart";
import type { ShippingOption } from "@/lib/commerce/shipping";
import { addressStep, contactStep } from "@/lib/commerce/checkout-schema";
import { shippingCountries } from "@/config/site";
import { site } from "@/config/site";
import { includedVat } from "@/lib/commerce/shipping";
import { intlLocale } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import { useCart, useHydrated } from "@/lib/store/client";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ProductImage } from "@/components/product/ProductImage";
import { Field } from "./Field";
import { cn } from "@/lib/cn";

type Values = { email: string; phone: string; fullName: string; line1: string; line2: string; postalCode: string; city: string; country: string; method: string; payment: "card" | "wallet" | "later"; notes: string; terms: boolean };
type Point = { id: string; carrier: string; name: string; address: string; distance: string; hours: string; demo: boolean };
type Quote = CartQuote & { shipping: ShippingOption[] | null };
export type CheckoutPrefill = Partial<Values>;

const ease = [0.16, 1, 0.3, 1] as const;

/** `payment`: "online" (card page next), "demo" (test page next) or "later" (no online payment yet: the shop arranges it). */
export function CheckoutForm({ prefill, payment, ratesConfirmed, signedIn }: { prefill: CheckoutPrefill; payment: "online" | "demo" | "later"; ratesConfirmed: boolean; signedIn: boolean }) {
  const later = payment === "later";
  const { d, fmt, money, href, locale } = useI18n();
  const hydrated = useHydrated();
  const lines = useCart((s) => s.lines);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [v, setV] = useState<Values>({ email: "", phone: "", fullName: "", line1: "", line2: "", postalCode: "", city: "", country: "BE", method: "", payment: later ? "later" : "card", notes: "", terms: false, ...prefill });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [quote, setQuote] = useState<Quote | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [point, setPoint] = useState<Point | null>(null);
  const [points, setPoints] = useState<Point[] | null>(null);
  const [pc, setPc] = useState("");
  const [summaryOpen, setSummaryOpen] = useState(false);

  const countries = useMemo(() => {
    const names = new Intl.DisplayNames([intlLocale[locale]], { type: "region" });
    return [...shippingCountries].map((c) => ({ code: c, name: names.of(c) ?? c })).sort((a, b) => (a.code === "BE" ? -1 : b.code === "BE" ? 1 : a.name.localeCompare(b.name, intlLocale[locale])));
  }, [locale]);

  const key = lines.map((l) => `${l.variantId}:${l.qty}`).join(",");
  const loadQuote = useCallback(async () => {
    const current = useCart.getState().lines;
    if (!current.length) return setQuote(null);
    const res = await fetch("/api/cart/quote", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ locale, country: v.country, lines: current.map((l) => ({ variantId: l.variantId, qty: l.qty })) }) });
    if (!res.ok) return;
    const q = (await res.json()) as Quote;
    setQuote(q);
    // Reconcile the local bag with the server (removed items, stock caps, new prices).
    const store = useCart.getState();
    for (const id of q.removed) store.remove(id);
    for (const l of q.lines) {
      if (l.issue === "unavailable") store.remove(l.variantId);
      else store.patch(l.variantId, { price: l.price, compareAtPrice: l.compareAtPrice, maxStock: l.stock, qty: Math.min(l.requestedQty, l.stock) });
    }
    if (q.removed.length || q.lines.some((l) => l.issue)) setNotice(d.checkout.pricesUpdated);
  }, [locale, v.country, d.checkout.pricesUpdated]);

  useEffect(() => {
    if (hydrated) void loadQuote();
  }, [hydrated, key, loadQuote]);

  // Keep a valid delivery method selected for the chosen country.
  const options = quote?.shipping ?? [];
  useEffect(() => {
    if (!options.length) return;
    if (!options.some((o) => o.id === v.method)) setV((x) => ({ ...x, method: options.find((o) => o.type === "home")?.id ?? options[0].id }));
  }, [options, v.method]);

  const method = options.find((o) => o.id === v.method) ?? null;
  const needsPoint = method?.type === "pickup";
  useEffect(() => {
    setPoint(null);
    setPoints(null);
  }, [v.method, v.country]);

  const set = <K extends keyof Values>(k: K, val: Values[K]) => {
    setV((x) => ({ ...x, [k]: val }));
    if (errors[k]) setErrors(({ [k]: _, ...rest }) => rest);
  };
  const err = (k: string) => errors[k];
  const msg = d.checkout.errors as Record<string, string>;

  const validate = (n: 1 | 2 | 3) => {
    const e: Record<string, string> = {};
    if (n === 1) {
      const r = contactStep.safeParse(v);
      if (!r.success) for (const i of r.error.issues) e[String(i.path[0])] = msg[String(i.path[0])] ?? msg.generic;
    }
    if (n === 2) {
      const r = addressStep.safeParse(v);
      if (!r.success) for (const i of r.error.issues) e[String(i.path[0])] = msg[String(i.path[0])] ?? msg.generic;
      if (needsPoint && !point) e.pickup = d.checkout.pickupRequired;
    }
    if (n === 3 && !v.terms) e.terms = d.checkout.termsRequired;
    setErrors(e);
    if (Object.keys(e).length) {
      requestAnimationFrame(() => document.querySelector<HTMLElement>("[aria-invalid='true'], [data-error='true']")?.focus());
      return false;
    }
    return true;
  };
  const next = (n: 1 | 2) => validate(n) && setStep((n + 1) as 2 | 3);

  const findPoints = async () => {
    if (!method || pc.trim().length < 3) return;
    const r = await fetch(`/api/pickup-points?carrier=${method.carrier}&country=${v.country}&postalCode=${encodeURIComponent(pc)}`);
    setPoints(((await r.json()) as { points: Point[] }).points);
  };

  const submit = async () => {
    if (!validate(1)) return setStep(1);
    if (!validate(2)) return setStep(2);
    if (!validate(3)) return;
    setSubmitting(true);
    setNotice(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...v,
          locale,
          pickupPoint: point ? { id: point.id, carrier: point.carrier, name: point.name, address: point.address } : null,
          lines: useCart.getState().lines.map((l) => ({ variantId: l.variantId, qty: l.qty })),
        }),
      });
      const j = await res.json();
      if (res.ok && j.url) {
        window.location.assign(j.url);
        return;
      }
      if (j.error === "stock" || j.error === "empty") {
        setNotice(d.checkout.errors.stock);
        await loadQuote();
      } else if (j.error === "pickup") {
        setStep(2);
        setErrors({ pickup: d.checkout.pickupRequired });
      } else setNotice(j.error === "payment" ? d.checkout.paymentError : d.checkout.errors.generic);
    } catch {
      setNotice(d.checkout.errors.generic);
    }
    setSubmitting(false);
  };

  if (hydrated && !lines.length)
    return (
      <div className="container-x flex flex-col items-center py-28 text-center">
        <p className="text-xl font-medium">{d.checkout.errors.empty}</p>
        <ButtonLink href={href("/shop")} className="mt-8" arrow>
          {d.cart.continue}
        </ButtonLink>
      </div>
    );

  const subtotal = quote?.subtotal ?? lines.reduce((a, l) => a + l.price * l.qty, 0);
  const ship = method?.price ?? null;
  const total = subtotal + (ship ?? 0);
  const input = (k: keyof Values) => ({
    id: `co-${k}`,
    value: v[k] as string,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => set(k, e.target.value as never),
    "aria-invalid": err(k) ? true : undefined,
    "aria-describedby": err(k) ? `co-${k}-error` : undefined,
    className: "field",
  });

  const Summary = (
    <div className="rounded-[10px] border border-line bg-paper p-5 sm:p-6">
      <ul className="divide-y divide-line">
        {lines.map((l) => (
          <li key={l.variantId} className="flex gap-3.5 py-3.5 first:pt-0">
            <span className="relative h-[4.5rem] w-14 shrink-0 overflow-visible rounded-[4px] bg-sand">
              <span className="absolute inset-0 overflow-hidden rounded-[4px]">{l.image && <ProductImage src={l.image} alt="" sizes="56px" />}</span>
              <span className="absolute -right-2 -top-2 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-court-900 px-1 text-[0.6875rem] font-semibold text-chalk tabular">{l.qty}</span>
            </span>
            <span className="min-w-0 flex-1 text-sm">
              <span className="block truncate font-medium">{l.name}</span>
              {l.optionLabel && <span className="block text-ink-mute">{l.optionName}: {l.optionLabel}</span>}
            </span>
            <span className="text-sm tabular">{money(l.price * l.qty)}</span>
          </li>
        ))}
      </ul>
      <dl className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
        <div className="flex justify-between"><dt className="text-ink-soft">{d.cart.subtotal}</dt><dd className="tabular">{money(subtotal)}</dd></div>
        {(quote?.savings ?? 0) > 0 && <div className="flex justify-between text-clay"><dt>{d.cart.savings}</dt><dd className="tabular">−{money(quote!.savings)}</dd></div>}
        <div className="flex justify-between"><dt className="text-ink-soft">{d.cart.shipping}</dt><dd className="tabular">{ship == null ? d.cart.shippingAtCheckout : ship === 0 ? d.cart.free : money(ship)}</dd></div>
        <div className="flex items-baseline justify-between border-t border-line pt-3 text-base font-medium"><dt>{d.cart.total}</dt><dd className="text-xl tabular">{money(total)}</dd></div>
        <p className="text-xs text-ink-mute">{fmt(d.cart.vatNote, { amount: money(includedVat(total, site.vatRate)) })}</p>
      </dl>
      <Link href={href("/cart")} className="mt-4 inline-block text-sm underline underline-offset-4">{d.checkout.editBag}</Link>
    </div>
  );

  const StepHead = ({ n, title, done, summary }: { n: 1 | 2 | 3; title: string; done: boolean; summary?: React.ReactNode }) => (
    <div className="flex items-start justify-between gap-4">
      <div className="flex items-center gap-3.5">
        <span className={cn("inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-mono text-xs transition-colors", done ? "bg-court-900 text-optic" : step === n ? "bg-optic text-court-950" : "border border-line-strong text-ink-mute")}>
          {done ? <Check className="h-4 w-4" strokeWidth={2.4} /> : n}
        </span>
        <div>
          <h2 className={cn("text-lg font-medium tracking-[-0.01em]", step !== n && !done && "text-ink-mute")}>{title}</h2>
          {done && step !== n && summary && <div className="mt-0.5 text-sm text-ink-soft">{summary}</div>}
        </div>
      </div>
      {done && step !== n && (
        <button type="button" onClick={() => setStep(n)} className="text-sm font-medium underline underline-offset-4">
          {d.common.edit}
        </button>
      )}
    </div>
  );

  return (
    <div className="container-x grid gap-10 pb-24 lg:grid-cols-12 lg:gap-14">
      {/* Mobile summary toggle */}
      <div className="lg:hidden">
        <button type="button" onClick={() => setSummaryOpen(!summaryOpen)} aria-expanded={summaryOpen} className="flex w-full items-center justify-between rounded-[8px] border border-line bg-paper px-4 py-3.5 text-sm">
          <span className="flex items-center gap-2">{summaryOpen ? d.checkout.hideSummary : d.checkout.showSummary}<ChevronDown className={cn("h-4 w-4 transition-transform", summaryOpen && "rotate-180")} /></span>
          <span className="font-medium tabular">{money(total)}</span>
        </button>
        <AnimatePresence initial={false}>
          {summaryOpen && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <div className="pt-3">{Summary}</div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <form className="space-y-4 lg:col-span-7" noValidate onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        {notice && <p className="rounded-[8px] bg-clay-soft px-4 py-3 text-sm text-clay-deep" role="alert">{notice}</p>}

        {/* Step 1 — contact */}
        <section className="rounded-[10px] border border-line bg-paper p-5 sm:p-7" aria-current={step === 1 ? "step" : undefined}>
          <StepHead n={1} title={d.checkout.contactTitle} done={step > 1} summary={<>{v.email} · {v.phone}</>} />
          <AnimatePresence initial={false}>
            {step === 1 && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.45, ease }} className="overflow-hidden">
                <div className="grid gap-5 pt-6 sm:grid-cols-2">
                  {!signedIn && (
                    <p className="text-sm text-ink-soft sm:col-span-2">
                      {d.checkout.haveAccount}{" "}
                      <Link href={href(`/account/login?next=${encodeURIComponent(`/${locale}/checkout`)}`)} className="font-medium text-ink underline underline-offset-4">{d.checkout.signIn}</Link>
                    </p>
                  )}
                  <Field label={d.checkout.email} error={err("email")} htmlFor="co-email"><input {...input("email")} type="email" autoComplete="email" inputMode="email" /></Field>
                  <Field label={d.checkout.phone} error={err("phone")} hint={d.checkout.phoneHint} htmlFor="co-phone"><input {...input("phone")} type="tel" autoComplete="tel" inputMode="tel" /></Field>
                  <div className="sm:col-span-2">
                    <Button type="button" onClick={() => next(1)} arrow>{d.common.next}</Button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* Step 2 — delivery */}
        <section className="rounded-[10px] border border-line bg-paper p-5 sm:p-7" aria-current={step === 2 ? "step" : undefined}>
          <StepHead n={2} title={d.checkout.deliveryTitle} done={step > 2} summary={<>{method?.label}{point ? ` · ${point.name}` : ` · ${v.line1}, ${v.postalCode} ${v.city}`}</>} />
          <AnimatePresence initial={false}>
            {step === 2 && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.45, ease }} className="overflow-hidden">
                <div className="grid gap-5 pt-6 sm:grid-cols-6">
                  <Field label={d.checkout.fullName} error={err("fullName")} htmlFor="co-fullName" className="sm:col-span-6"><input {...input("fullName")} autoComplete="name" /></Field>
                  <Field label={d.checkout.address1} error={err("line1")} htmlFor="co-line1" className="sm:col-span-4"><input {...input("line1")} autoComplete="address-line1" /></Field>
                  <Field label={d.checkout.address2} optional={d.common.optional} htmlFor="co-line2" className="sm:col-span-2"><input {...input("line2")} autoComplete="address-line2" /></Field>
                  <Field label={d.checkout.postalCode} error={err("postalCode")} htmlFor="co-postalCode" className="sm:col-span-2"><input {...input("postalCode")} autoComplete="postal-code" /></Field>
                  <Field label={d.checkout.city} error={err("city")} htmlFor="co-city" className="sm:col-span-2"><input {...input("city")} autoComplete="address-level2" /></Field>
                  <Field label={d.checkout.country} error={err("country")} htmlFor="co-country" className="sm:col-span-2">
                    <select {...input("country")} autoComplete="country">
                      {countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
                    </select>
                  </Field>
                </div>

                <fieldset className="mt-8" data-error={err("method") ? "true" : undefined}>
                  <legend className="mb-3 text-sm font-medium">{d.checkout.methodTitle}</legend>
                  <div className="space-y-2.5">
                    {options.map((o) => {
                      const on = o.id === v.method;
                      const Icon = o.type === "pickup" ? MapPin : o.type === "express" ? Zap : Truck;
                      return (
                        <label key={o.id} className={cn("flex cursor-pointer items-center gap-4 rounded-[8px] border px-4 py-3.5 transition-colors", on ? "border-court-900 bg-court-100/40" : "border-line-strong hover:border-ink")}>
                          <input type="radio" name="method" value={o.id} checked={on} onChange={() => set("method", o.id)} className="sr-only" />
                          <span className={cn("inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border", on ? "border-court-900 bg-court-900" : "border-line-strong")}>{on && <span className="h-2 w-2 rounded-full bg-optic" />}</span>
                          <Icon className="h-5 w-5 shrink-0 text-court-600" strokeWidth={1.5} />
                          <span className="flex-1 text-sm">
                            <span className="block font-medium">{o.label}</span>
                            <span className="block text-ink-mute">{o.eta}</span>
                          </span>
                          <span className="text-sm font-medium tabular">{o.free ? <span className="text-court-700">{d.cart.free}</span> : money(o.price)}</span>
                        </label>
                      );
                    })}
                    {quote && !options.length && <p className="text-sm text-clay">{d.checkout.methodUnavailable}</p>}
                  </div>
                  {!ratesConfirmed && <p className="mt-3 text-xs text-ink-mute">{d.checkout.ratesPlaceholder}</p>}
                </fieldset>

                {needsPoint && (
                  <div className="mt-6 rounded-[8px] border border-line bg-chalk p-4 sm:p-5" data-error={err("pickup") ? "true" : undefined} tabIndex={-1}>
                    <p className="text-sm font-medium">{d.checkout.pickupTitle}</p>
                    <div className="mt-3 flex gap-2">
                      <input value={pc} onChange={(e) => setPc(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void findPoints(); } }} placeholder={d.checkout.pickupSearch} aria-label={d.checkout.pickupSearch} className="field" inputMode="numeric" autoComplete="postal-code" />
                      <Button type="button" variant="outline" onClick={findPoints}>{d.checkout.pickupFind}</Button>
                    </div>
                    {points === null ? (
                      <p className="mt-3 text-xs text-ink-mute">{d.checkout.pickupNone}</p>
                    ) : (
                      <ul className="mt-4 space-y-2">
                        {points.map((p) => (
                          <li key={p.id}>
                            <button type="button" onClick={() => { setPoint(p); setErrors(({ pickup: _, ...r }) => r); }} aria-pressed={point?.id === p.id} className={cn("flex w-full items-start justify-between gap-3 rounded-[6px] border px-3.5 py-3 text-left text-sm transition-colors", point?.id === p.id ? "border-court-900 bg-court-100/40" : "border-line-strong hover:border-ink")}>
                              <span><span className="block font-medium">{p.name}</span><span className="block text-ink-mute">{p.address}{p.hours ? ` · ${p.hours}` : ""}</span></span>
                              <span className="shrink-0 text-xs text-ink-mute">{point?.id === p.id ? <span className="font-medium text-court-700">{d.checkout.selected}</span> : p.distance}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                    {points?.some((p) => p.demo) && <p className="mt-3 text-xs text-ink-mute">{d.checkout.pickupDemo}</p>}
                    {err("pickup") && <p className="mt-2 text-sm text-clay" role="alert">{err("pickup")}</p>}
                  </div>
                )}
                <div className="mt-7">
                  <Button type="button" onClick={() => next(2)} arrow>{d.common.next}</Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* Step 3 — payment */}
        <section className="rounded-[10px] border border-line bg-paper p-5 sm:p-7" aria-current={step === 3 ? "step" : undefined}>
          <StepHead n={3} title={d.checkout.paymentTitle} done={false} />
          <AnimatePresence initial={false}>
            {step === 3 && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.45, ease }} className="overflow-hidden">
                {later ? (
                  <p className="mt-6 rounded-[8px] bg-optic-soft px-4 py-3.5 text-sm leading-relaxed text-court-900">{d.checkout.manualPayment}</p>
                ) : (
                <div className="space-y-2.5 pt-6">
                  {([
                    ["card", CreditCard, d.checkout.paymentCard, d.checkout.paymentCardText],
                    ["wallet", Smartphone, d.checkout.paymentWallet, d.checkout.paymentWalletText],
                  ] as const).map(([id, Icon, title, text]) => {
                    const on = v.payment === id;
                    return (
                      <label key={id} className={cn("flex cursor-pointer items-center gap-4 rounded-[8px] border px-4 py-3.5 transition-colors", on ? "border-court-900 bg-court-100/40" : "border-line-strong hover:border-ink")}>
                        <input type="radio" name="payment" value={id} checked={on} onChange={() => set("payment", id)} className="sr-only" />
                        <span className={cn("inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border", on ? "border-court-900 bg-court-900" : "border-line-strong")}>{on && <span className="h-2 w-2 rounded-full bg-optic" />}</span>
                        <Icon className="h-5 w-5 text-court-600" strokeWidth={1.5} />
                        <span className="text-sm"><span className="block font-medium">{title}</span><span className="block text-ink-mute">{text}</span></span>
                      </label>
                    );
                  })}
                  <p className="pt-1 text-sm text-ink-mute">{d.checkout.paymentNote}</p>
                  {payment === "demo" && <p className="rounded-[6px] border border-dashed border-line-strong px-4 py-3 text-sm text-ink-soft">{d.checkout.demoPayment}</p>}
                </div>
                )}
                <Field label={d.checkout.notes} optional={d.common.optional} htmlFor="co-notes" className="mt-6">
                  <textarea {...input("notes")} rows={3} maxLength={500} placeholder={d.checkout.notesPlaceholder} />
                </Field>
                <label className="mt-6 flex cursor-pointer items-start gap-3 text-sm" data-error={err("terms") ? "true" : undefined}>
                  <input type="checkbox" checked={v.terms} onChange={(e) => set("terms", e.target.checked)} className="mt-0.5 h-[18px] w-[18px] shrink-0 accent-court-900" aria-invalid={err("terms") ? true : undefined} />
                  <span>
                    {d.checkout.terms}{" "}
                    <Link href={href("/legal/terms")} target="_blank" className="underline underline-offset-2">{d.footer.terms}</Link> ·{" "}
                    <Link href={href("/legal/privacy")} target="_blank" className="underline underline-offset-2">{d.footer.privacy}</Link>
                  </span>
                </label>
                {err("terms") && <p className="mt-1.5 text-sm text-clay" role="alert">{err("terms")}</p>}
                <Button type="submit" size="lg" disabled={submitting} className="mt-7 w-full sm:w-auto">
                  <Lock className="h-4 w-4" />
                  {submitting ? d.checkout.placing : `${later ? d.checkout.placeOrderManual : d.checkout.placeOrder} · ${money(total)}`}
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </form>

      <aside className="hidden lg:col-span-5 lg:block">
        <div className="sticky top-[calc(var(--header-h)+1.5rem)]">
          <h2 className="t-eyebrow mb-4 text-ink-soft">{d.checkout.summary}</h2>
          {Summary}
          <p className="mt-4 flex items-center gap-2 text-xs text-ink-mute"><Lock className="h-3.5 w-3.5" />{d.checkout.secure}</p>
        </div>
      </aside>
    </div>
  );
}
