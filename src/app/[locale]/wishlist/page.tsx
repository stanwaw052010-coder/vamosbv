import type { Metadata } from "next";
import { resolveLocale, getI18n } from "@/lib/i18n/server";
import { PageIntro } from "@/components/lists/PageIntro";
import { WishlistView } from "@/components/lists/WishlistView";

export async function generateMetadata({ params }: PageProps<"/[locale]/wishlist">): Promise<Metadata> {
  const { d } = getI18n(await resolveLocale(params));
  return { title: d.wishlist.title, robots: { index: false } };
}

export default async function WishlistPage({ params }: PageProps<"/[locale]/wishlist">) {
  const locale = await resolveLocale(params);
  const { d, href } = getI18n(locale);
  return (
    <>
      <PageIntro title={d.wishlist.title} crumbs={[{ label: d.product.home, href: href("/") }, { label: d.wishlist.title }]} />
      <WishlistView />
    </>
  );
}
