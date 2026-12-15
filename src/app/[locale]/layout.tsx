import type { Metadata, Viewport } from "next";
import "../globals.css";
import { fontVars } from "../fonts";
import { locales, intlLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { resolveLocale } from "@/lib/i18n/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getAllProducts, getCategoryTree } from "@/lib/catalog/queries";
import { getPosts } from "@/lib/content/posts";
import { getSettings } from "@/lib/settings";
import { festiveState } from "@/lib/festive";
import { site } from "@/config/site";
import { Providers } from "@/components/layout/Providers";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { QuickBooking } from "@/components/stringing/QuickBooking";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { SearchOverlay } from "@/components/layout/SearchOverlay";
import { MobileNav } from "@/components/layout/MobileNav";
import { Toaster } from "@/components/layout/Toaster";
import { CompareTray } from "@/components/layout/CompareTray";
import { activeProvider } from "@/lib/payments";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const d = getDictionary(locale);
  return {
    metadataBase: new URL(site.url),
    title: { default: d.meta.title, template: "%s — Vamos" },
    description: d.meta.description,
    applicationName: "Vamos",
    openGraph: { type: "website", siteName: "Vamos", locale: intlLocale[locale].replace("-", "_"), title: d.meta.title, description: d.meta.description, images: [{ url: "/brand/og.png", width: 1200, height: 630, alt: "Vamos" }] },
    twitter: { card: "summary_large_image", title: d.meta.title, description: d.meta.description, images: ["/brand/og.png"] },
    // Until the store goes live with real content, keep the demo out of search engines.
    robots: site.demoMode ? { index: false, follow: false } : undefined,
  };
}

export const viewport: Viewport = {
  themeColor: "#f6f5ee",
  width: "device-width",
  initialScale: 1,
};

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const locale = (await resolveLocale(params)) as Locale;
  const dictionary = getDictionary(locale);
  const [user, categories, products, posts, settings] = await Promise.all([getCurrentUser(), getCategoryTree(locale), getAllProducts(locale), getPosts(locale, 1), getSettings()]);
  // Offers and journal links only when there is something to show.
  const nav = { sale: products.some((p) => p.compareAtPrice && p.compareAtPrice > p.price), journal: posts.length > 0 };
  const clientUser = user ? { id: user.id, name: user.name, email: user.email, role: user.role } : null;

  return (
    <html lang={locale} className={fontVars} data-scroll-behavior="smooth">
      <body className="flex min-h-dvh flex-col">
        <Providers locale={locale} dictionary={dictionary} user={clientUser}>
          <a href="#main" className="sr-only z-[100] rounded-full bg-court-900 px-4 py-2 text-chalk focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
            {dictionary.common.skip}
          </a>
          <Header categories={categories} nav={nav} demoBar={activeProvider() === "manual" ? dictionary.common.manualBanner : site.demoMode ? dictionary.common.demoBanner : null} festive={!!festiveState(settings.festive.newYear)} />
          <main id="main" className="flex-1">
            {children}
          </main>
          <Footer locale={locale} categories={categories} nav={nav} />
          <CartDrawer />
          <QuickBooking />
          <SearchOverlay />
          <MobileNav categories={categories} nav={nav} />
          <CompareTray />
          <Toaster />
        </Providers>
      </body>
    </html>
  );
}
