import type { Metadata } from "next";
import { resolveLocale, getI18n } from "@/lib/i18n/server";
import { PageIntro } from "@/components/lists/PageIntro";
import { CartView } from "@/components/cart/CartView";
import { activeProvider } from "@/lib/payments";

export async function generateMetadata({ params }: PageProps<"/[locale]/cart">): Promise<Metadata> {
  const { d } = getI18n(await resolveLocale(params));
  return { title: d.cart.title, robots: { index: false } };
}

export default async function CartPage({ params }: PageProps<"/[locale]/cart">) {
  const locale = await resolveLocale(params);
  const { d, href } = getI18n(locale);
  return (
    <>
      <PageIntro title={d.cart.title} crumbs={[{ label: d.product.home, href: href("/") }, { label: d.cart.title }]} />
      <CartView onlinePayment={activeProvider() !== "manual"} />
    </>
  );
}
