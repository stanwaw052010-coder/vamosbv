import type { Metadata } from "next";
import { resolveLocale, getI18n } from "@/lib/i18n/server";
import { PageIntro } from "@/components/lists/PageIntro";
import { CompareView } from "@/components/lists/CompareView";

export async function generateMetadata({ params }: PageProps<"/[locale]/compare">): Promise<Metadata> {
  const { d } = getI18n(await resolveLocale(params));
  return { title: d.compare.title, robots: { index: false } };
}

export default async function ComparePage({ params }: PageProps<"/[locale]/compare">) {
  const locale = await resolveLocale(params);
  const { d, href } = getI18n(locale);
  return (
    <>
      <PageIntro title={d.compare.title} crumbs={[{ label: d.product.home, href: href("/") }, { label: d.compare.title }]} />
      <CompareView />
    </>
  );
}
