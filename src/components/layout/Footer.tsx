import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { activeProvider } from "@/lib/payments";
import type { CategoryNode } from "@/lib/catalog/types";
import type { Locale } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";
import { getSettings } from "@/lib/settings";
import { LogoMark, Wordmark } from "@/components/brand/Logo";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { InstagramIcon } from "@/components/brand/SocialIcons";

const PAYMENTS = ["Visa", "Mastercard", "Bancontact", "Apple Pay", "Google Pay"];
const CARRIERS = ["bpost", "DHL"];

export async function Footer({ locale, categories, nav }: { locale: Locale; categories: CategoryNode[]; nav: { sale: boolean; journal: boolean } }) {
  const { d, href } = getI18n(locale);
  const { store } = await getSettings();
  const hasContact = !!(store.email || store.phone || store.address);
  const col = "t-eyebrow mb-5 text-chalk/50";
  const link = "text-[0.9375rem] text-chalk/80 transition-colors hover:text-optic";

  return (
    <footer className="on-dark relative mt-auto overflow-hidden bg-court-900 text-chalk">
      <div className="container-x relative pt-20 sm:pt-24">
        <div className="grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <LogoMark className="h-14 w-auto" ink="#f6f5ee" gap="#1a3125" />
            <p className="mt-7 max-w-xs text-[1.35rem] font-light leading-snug tracking-[-0.01em] text-chalk/90">{d.footer.tagline}</p>
            {store.instagramHandle && (
              <a
                href={`https://instagram.com/${store.instagramHandle.replace(/^@/, "")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-7 inline-flex items-center gap-2.5 rounded-full border border-chalk/20 px-4 py-2 text-sm transition-colors hover:border-optic hover:text-optic"
              >
                <InstagramIcon className="h-4 w-4" />@{store.instagramHandle.replace(/^@/, "")}
              </a>
            )}
          </div>

          <nav aria-label={d.footer.shop} className="lg:col-span-3">
            <p className={col}>{d.footer.shop}</p>
            <ul className="grid grid-cols-2 gap-x-6 gap-y-3 lg:grid-cols-1">
              {categories.map((c) => (
                <li key={c.slug}>
                  <Link href={href(`/shop/${c.slug}`)} className={link}>
                    {c.name}
                  </Link>
                </li>
              ))}
              {nav.sale && (
                <li>
                  <Link href={href("/sale")} className="text-[0.9375rem] text-optic transition-colors hover:text-chalk">
                    {d.nav.sale}
                  </Link>
                </li>
              )}
            </ul>
          </nav>

          <nav aria-label={d.footer.help} className="lg:col-span-2">
            <p className={col}>{d.footer.help}</p>
            <ul className="space-y-3">
              <li><Link href={href("/stringing")} className={link}>{d.nav.stringing}</Link></li>
              <li><Link href={href("/stringing/string-finder")} className={link}>{d.nav.stringFinder}</Link></li>
              <li><Link href={href("/racket-finder")} className={link}>{d.nav.racketFinder}</Link></li>
              <li><Link href={href("/delivery")} className={link}>{d.nav.delivery}</Link></li>
              <li><Link href={href("/contact")} className={link}>{d.nav.contact}</Link></li>
              <li><Link href={href("/account")} className={link}>{d.nav.account}</Link></li>
              <li><Link href={href("/wishlist")} className={link}>{d.nav.wishlist}</Link></li>
              <li><Link href={href("/compare")} className={link}>{d.nav.compare}</Link></li>
            </ul>
            <p className={`${col} mt-10`}>{d.footer.company}</p>
            <ul className="space-y-3">
              <li><Link href={href("/about")} className={link}>{d.nav.about}</Link></li>
              {nav.journal && <li><Link href={href("/journal")} className={link}>{d.nav.journal}</Link></li>}
            </ul>
          </nav>

          <div className="lg:col-span-3">
            <p className={col}>{d.contact.details}</p>
            {hasContact ? (
              <address className="space-y-2 text-[0.9375rem] not-italic text-chalk/80">
                {store.legalName && <p className="text-chalk">{store.legalName}</p>}
                {store.address && <p className="whitespace-pre-line">{store.address}</p>}
                {store.email && (
                  <p>
                    <a href={`mailto:${store.email}`} className="hover:text-optic">{store.email}</a>
                  </p>
                )}
                {store.phone && (
                  <p>
                    <a href={`tel:${store.phone.replace(/\s/g, "")}`} className="hover:text-optic">{store.phone}</a>
                  </p>
                )}
                {store.vatNumber && <p className="text-chalk/50">VAT {store.vatNumber}</p>}
              </address>
            ) : (
              <p className="rounded-[6px] border border-dashed border-chalk/20 px-4 py-3 text-sm text-chalk/55">{d.common.placeholder}</p>
            )}
            <Link href={href("/contact")} className="group mt-6 inline-flex items-center gap-2 text-sm font-medium text-optic">
              {d.contact.title}
              <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>

        <div className="mt-20 grid gap-8 border-t border-chalk/12 pt-8 md:grid-cols-2">
          {/* Card logos only once cards can really be paid online. */}
          {activeProvider() === "manual" ? (
            <span className="hidden md:block" />
          ) : (
            <div>
              <p className="t-label mb-3 text-chalk/45">{d.footer.payments}</p>
              <ul className="flex flex-wrap gap-1.5">
                {PAYMENTS.map((p) => (
                  <li key={p} className="rounded-[4px] border border-chalk/15 px-2.5 py-1 text-xs text-chalk/75">{p}</li>
                ))}
              </ul>
            </div>
          )}
          <div className="md:text-right">
            <p className="t-label mb-3 text-chalk/45">{d.footer.shipping}</p>
            <ul className="flex flex-wrap gap-1.5 md:justify-end">
              {CARRIERS.map((p) => (
                <li key={p} className="rounded-[4px] border border-chalk/15 px-2.5 py-1 text-xs text-chalk/75">{p}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="container-x relative mt-16" aria-hidden>
        <Wordmark className="w-full text-court-800" ink="currentColor" />
      </div>

      <div className="container-x relative flex flex-col gap-4 border-t border-chalk/12 py-6 text-xs text-chalk/50 sm:flex-row sm:items-center sm:justify-between">
        <p>
          © {new Date().getFullYear()} Vamos{store.legalName ? ` — ${store.legalName}` : ""}. {d.footer.rights}
        </p>
        <div className="flex items-center gap-5">
          <Link href={href("/legal/privacy")} className="hover:text-chalk">{d.footer.privacy}</Link>
          <Link href={href("/legal/terms")} className="hover:text-chalk">{d.footer.terms}</Link>
          <div className="text-chalk/80">
            <LanguageSwitcher tone="light" up />
          </div>
        </div>
      </div>
    </footer>
  );
}
