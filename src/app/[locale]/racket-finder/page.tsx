import type { Metadata } from "next";
import { resolveLocale, getI18n } from "@/lib/i18n/server";
import { alternates } from "@/lib/seo";
import { getAllProducts } from "@/lib/catalog/queries";
import { isAdultRacket, isJuniorRacket } from "@/lib/stringing/finder";
import { PageIntro } from "@/components/lists/PageIntro";
import { RacketFinder } from "@/components/stringing/RacketFinder";

export async function generateMetadata({ params }: PageProps<"/[locale]/racket-finder">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const { d } = getI18n(locale);
  return { title: d.finder.metaRacket, description: d.finder.racketIntro, alternates: alternates(locale, "/racket-finder") };
}

export default async function RacketFinderPage({ params }: PageProps<"/[locale]/racket-finder">) {
  const locale = await resolveLocale(params);
  const { d, href } = getI18n(locale);
  const rackets = (await getAllProducts(locale)).filter((p) => isAdultRacket(p) || isJuniorRacket(p));
  return (
    <div className="pb-24">
      <PageIntro title={d.finder.racketTitle} lead={d.finder.racketIntro} crumbs={[{ label: d.product.home, href: href("/") }, { label: d.finder.racketTitle }]} />
      <div className="container-x">
        <RacketFinder rackets={rackets} />
      </div>
    </div>
  );
}
