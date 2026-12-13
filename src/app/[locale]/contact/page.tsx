import type { Metadata } from "next";
import { Clock, Mail, MapPin, Phone, Receipt } from "lucide-react";
import { resolveLocale, getI18n } from "@/lib/i18n/server";
import { alternates } from "@/lib/seo";
import { getSettings } from "@/lib/settings";
import { getAllProducts } from "@/lib/catalog/queries";
import { PageIntro } from "@/components/lists/PageIntro";
import { ContactForm } from "@/components/content/ContactForm";
import { InstagramIcon } from "@/components/brand/SocialIcons";

export async function generateMetadata({ params }: PageProps<"/[locale]/contact">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const { d } = getI18n(locale);
  return { title: d.contact.title, description: d.contact.intro, alternates: alternates(locale, "/contact") };
}

export default async function ContactPage({ params, searchParams }: PageProps<"/[locale]/contact">) {
  const locale = await resolveLocale(params);
  const { d, href, fmt } = getI18n(locale);
  // "Ask for the price" on a product page links here with ?product=<slug>.
  const slug = (await searchParams).product;
  const asked = typeof slug === "string" ? (await getAllProducts(locale)).find((p) => p.slug === slug) : undefined;
  const askedName = asked ? (asked.name.toLowerCase().startsWith(asked.brand.toLowerCase()) ? asked.name : `${asked.brand} ${asked.name}`.trim()) : "";
  const prefill = asked ? { message: fmt(d.contact.askProduct, { name: askedName }) } : undefined;
  const { store } = await getSettings();
  const rows = [
    { icon: Mail, label: d.contact.email, value: store.email, href: store.email ? `mailto:${store.email}` : undefined },
    { icon: Phone, label: d.account.phone, value: store.phone, href: store.phone ? `tel:${store.phone.replace(/[^\d+]/g, "")}` : undefined },
    { icon: MapPin, label: d.contact.details, value: [store.legalName, store.address].filter(Boolean).join("\n") },
    { icon: Clock, label: d.contact.hours, value: store.openingHours },
    { icon: Receipt, label: "VAT", value: store.vatNumber },
  ];
  const any = rows.some((r) => r.value);
  return (
    <>
      <PageIntro title={d.contact.title} lead={d.contact.intro} crumbs={[{ label: d.product.home, href: href("/") }, { label: d.contact.title }]} />
      <div className="container-x grid gap-12 pb-24 lg:grid-cols-12">
        <section className="lg:col-span-7">
          <ContactForm key={asked?.slug} prefill={prefill} />
        </section>
        <aside className="lg:col-span-4 lg:col-start-9">
          <div className="rounded-[10px] bg-court-900 p-7 text-chalk sm:p-8">
            <h2 className="t-eyebrow text-optic">{d.contact.details}</h2>
            {any ? (
              <dl className="mt-6 space-y-5">
                {rows.filter((r) => r.value).map((r) => (
                  <div key={r.label} className="flex gap-4">
                    <r.icon className="mt-0.5 h-5 w-5 shrink-0 text-optic" strokeWidth={1.5} />
                    <div>
                      <dt className="text-xs uppercase tracking-[0.12em] text-chalk/55">{r.label}</dt>
                      <dd className="mt-1 whitespace-pre-line">{r.href ? <a href={r.href} className="underline decoration-chalk/30 underline-offset-4 hover:decoration-optic">{r.value}</a> : r.value}</dd>
                    </div>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="mt-6 rounded-[8px] border border-dashed border-chalk/25 px-4 py-3 text-sm text-chalk/70">{d.common.placeholder}</p>
            )}
            {store.instagramHandle && (
              <a href={`https://www.instagram.com/${store.instagramHandle.replace(/^@/, "")}/`} target="_blank" rel="noopener noreferrer" className="mt-8 inline-flex items-center gap-2.5 rounded-full border border-chalk/25 px-4 py-2 text-sm hover:border-optic hover:text-optic">
                <InstagramIcon className="h-4 w-4" />@{store.instagramHandle.replace(/^@/, "")}
              </a>
            )}
          </div>
          <p className="mt-4 text-sm text-ink-mute">{d.contact.responsePending}</p>
        </aside>
      </div>
    </>
  );
}
