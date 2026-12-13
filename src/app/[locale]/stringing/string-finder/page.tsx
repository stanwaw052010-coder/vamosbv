import type { Metadata } from "next";
import { resolveLocale, getI18n } from "@/lib/i18n/server";
import { alternates } from "@/lib/seo";
import { stringOptions } from "@/lib/stringing/server";
import { PageIntro } from "@/components/lists/PageIntro";
import { StringFinder } from "@/components/stringing/StringFinder";

export async function generateMetadata({ params }: PageProps<"/[locale]/stringing/string-finder">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const { d } = getI18n(locale);
  return { title: d.finder.metaString, description: d.finder.stringIntro, alternates: alternates(locale, "/stringing/string-finder") };
}

export default async function StringFinderPage({ params }: PageProps<"/[locale]/stringing/string-finder">) {
  const locale = await resolveLocale(params);
  const { d, href } = getI18n(locale);
  return (
    <div className="pb-24">
      <PageIntro
        title={d.finder.stringTitle}
        eyebrow={d.stringing.eyebrow}
        lead={d.finder.stringIntro}
        crumbs={[{ label: d.product.home, href: href("/") }, { label: d.stringing.title, href: href("/stringing") }, { label: d.finder.stringTitle }]}
      />
      <div className="container-x">
        <div className="rounded-[14px] border border-line bg-paper p-5 sm:p-8 lg:p-10">
          <StringFinder options={await stringOptions(locale)} />
        </div>
      </div>
    </div>
  );
}
