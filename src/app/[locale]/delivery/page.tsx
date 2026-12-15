import type { Metadata } from "next";
import { CreditCard, PackageCheck, RotateCcw, Truck } from "lucide-react";
import { resolveLocale, getI18n } from "@/lib/i18n/server";
import { intlLocale, tr } from "@/lib/i18n/config";
import { alternates } from "@/lib/seo";
import { getSettings } from "@/lib/settings";
import { activeProvider } from "@/lib/payments";
import { PageIntro } from "@/components/lists/PageIntro";
import { Markdown } from "@/components/content/Markdown";

export async function generateMetadata({ params }: PageProps<"/[locale]/delivery">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const { d } = getI18n(locale);
  return { title: d.delivery.title, description: d.delivery.intro, alternates: alternates(locale, "/delivery") };
}

function Block({ icon: Icon, title, children }: { icon: typeof Truck; title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-6 border-t border-line py-12 lg:grid-cols-12 lg:py-16">
      <div className="flex items-center gap-4 lg:col-span-4 lg:items-start">
        <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-court-900 text-optic"><Icon className="h-5 w-5" strokeWidth={1.5} /></span>
        <h2 className="text-2xl font-medium tracking-[-0.02em] lg:mt-1.5">{title}</h2>
      </div>
      <div className="min-w-0 lg:col-span-8">{children}</div>
    </section>
  );
}

export default async function DeliveryPage({ params }: PageProps<"/[locale]/delivery">) {
  const locale = await resolveLocale(params);
  const { d, fmt, money, href } = getI18n(locale);
  const { shipping, policies } = await getSettings();
  const methods = shipping.methods.filter((m) => m.enabled);
  const regions = new Intl.DisplayNames([intlLocale[locale]], { type: "region" });
  const zoneLabel = (countries: string[]) => (countries.length <= 3 ? countries.map((c) => regions.of(c) ?? c).join(", ") : null);
  return (
    <>
      <PageIntro title={d.delivery.title} lead={d.delivery.intro} crumbs={[{ label: d.product.home, href: href("/") }, { label: d.delivery.title }]} />
      <div className="container-x pb-24">
        {!shipping.confirmed && <p className="mb-10 rounded-[8px] bg-optic-soft px-5 py-3.5 text-sm text-court-900">{d.delivery.demoRates}</p>}

        <Block icon={Truck} title={d.delivery.shippingTitle}>
          <div className="-mx-[var(--gutter)] overflow-x-auto px-[var(--gutter)] sm:mx-0 sm:px-0">
            <table className="w-full min-w-[40rem] border-separate border-spacing-0 overflow-hidden rounded-[10px] border border-line text-sm">
              <thead className="bg-sand/60 text-left">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">{d.delivery.method}</th>
                  {shipping.zones.map((z, i) => (
                    <th key={z.id} scope="col" className="px-4 py-3 text-right font-medium">
                      {zoneLabel(z.countries) ?? `${d.delivery.zone} ${i + 1}`}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-paper">
                {methods.map((m) => (
                  <tr key={m.id}>
                    <th scope="row" className="border-t border-line px-4 py-3.5 text-left font-normal">
                      <span className="block font-medium">{tr(m.label, locale)}</span>
                      <span className="block text-ink-mute">{tr(m.eta, locale)}</span>
                    </th>
                    {shipping.zones.map((z) => {
                      const r = m.rates[z.id];
                      return <td key={z.id} className="border-t border-line px-4 py-3.5 text-right tabular">{r == null ? <span className="text-ink-mute">{d.delivery.notAvailable}</span> : money(r)}</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {shipping.zones.some((z) => !zoneLabel(z.countries)) && (
            <dl className="mt-5 space-y-2 text-sm text-ink-soft">
              {shipping.zones.map((z, i) =>
                zoneLabel(z.countries) ? null : (
                  <div key={z.id}>
                    <dt className="inline font-medium text-ink">{d.delivery.zone} {i + 1}: </dt>
                    <dd className="inline">{z.countries.map((c) => regions.of(c) ?? c).sort((a, b) => a.localeCompare(b, intlLocale[locale])).join(", ")}</dd>
                  </div>
                ),
              )}
            </dl>
          )}
          {shipping.freeShippingThreshold != null && (
            <div className="mt-8 flex items-start gap-4 rounded-[10px] bg-court-900 p-6 text-chalk">
              <span className="font-serif text-4xl italic leading-none text-optic">0 €</span>
              <div>
                <p className="font-medium">{d.delivery.freeTitle}</p>
                <p className="mt-1 text-sm text-chalk/75">{fmt(d.delivery.freeText, { amount: money(shipping.freeShippingThreshold) })}</p>
              </div>
            </div>
          )}
        </Block>

        <Block icon={CreditCard} title={d.delivery.paymentTitle}>
          {activeProvider() === "manual" ? (
            <p className="max-w-2xl text-ink-soft">{d.checkout.manualPayment}</p>
          ) : (
            <>
              <ul className="flex flex-wrap gap-2">
                {["Visa", "Mastercard", "Bancontact", "Apple Pay", "Google Pay"].map((p) => (
                  <li key={p} className="rounded-full border border-line-strong px-4 py-2 text-sm">{p}</li>
                ))}
              </ul>
              <p className="mt-5 max-w-2xl text-ink-soft">{d.delivery.paymentText}</p>
            </>
          )}
        </Block>

        <Block icon={PackageCheck} title={d.delivery.processingTitle}>
          <p className="max-w-2xl text-ink-soft">{d.delivery.processingText}</p>
        </Block>

        <Block icon={RotateCcw} title={d.delivery.returnsTitle}>
          {policies.returns ? <Markdown source={tr(policies.returns, locale)} /> : <p className="max-w-2xl rounded-[10px] border border-dashed border-line-strong px-6 py-5 text-ink-soft">{d.delivery.returnsPending}</p>}
        </Block>
      </div>
    </>
  );
}
