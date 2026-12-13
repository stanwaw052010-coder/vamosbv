import type { Metadata } from "next";
import { resolveLocale, getI18n } from "@/lib/i18n/server";
import { tr } from "@/lib/i18n/config";
import { alternates } from "@/lib/seo";
import { getSettings } from "@/lib/settings";
import { PageIntro } from "@/components/lists/PageIntro";
import { Markdown } from "@/components/content/Markdown";
import { ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";

export async function generateMetadata({ params }: PageProps<"/[locale]/about">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const { d } = getI18n(locale);
  return { title: d.about.title, description: d.about.lead, alternates: alternates(locale, "/about") };
}

export default async function AboutPage({ params }: PageProps<"/[locale]/about">) {
  const locale = await resolveLocale(params);
  const { d, href } = getI18n(locale);
  const story = (await getSettings()).store.about;
  return (
    <>
      <PageIntro eyebrow={d.about.eyebrow} title={d.about.title} lead={d.about.lead} crumbs={[{ label: d.product.home, href: href("/") }, { label: d.about.title }]} />
      <div className="container-x">
        <div className="relative aspect-[16/10] overflow-hidden rounded-[14px] bg-clay sm:aspect-[21/9]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/demo/products/kinetik-velocity-100/4.svg" alt="" className="h-full w-full object-cover" />
          <span className="t-label absolute bottom-4 left-4 rounded-full bg-paper/90 px-3 py-1 text-ink-soft backdrop-blur">{d.common.demoContent}</span>
        </div>
      </div>
      <section className="container-x grid gap-10 py-20 lg:grid-cols-12 lg:py-28">
        <h2 className="t-display text-[clamp(2rem,4vw,3rem)] lg:col-span-4">{d.about.valuesTitle}</h2>
        <div className="lg:col-span-7 lg:col-start-6">
          {story ? (
            <Markdown source={tr(story, locale)} />
          ) : (
            <p className="rounded-[10px] border border-dashed border-line-strong px-6 py-5 text-ink-soft">{d.about.storyPending}</p>
          )}
          <ol className="mt-12 grid gap-px overflow-hidden rounded-[10px] border border-line bg-line sm:grid-cols-2">
            {d.home.values.map((v, i) => (
              <Reveal as="li" key={v.title} delay={i * 0.06} className="bg-paper p-6 sm:p-7">
                <span className="font-mono text-xs tracking-[0.14em] text-court-600">0{i + 1}</span>
                <h3 className="mt-6 text-xl font-medium tracking-[-0.02em]">{v.title}</h3>
                <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink-soft">{v.text}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>
      <section className="border-b border-chalk/10 bg-court-900 text-chalk">
        <div className="container-x flex flex-col items-start gap-8 py-16 sm:flex-row sm:items-center sm:justify-between sm:py-20">
          <p className="t-display max-w-2xl text-[clamp(1.8rem,4vw,3rem)]">
            {d.home.heroTitleA} <span className="font-serif italic text-optic">{d.home.heroTitleB}</span>
          </p>
          <ButtonLink href={href("/shop")} variant="accent" size="lg" arrow>{d.about.cta}</ButtonLink>
        </div>
      </section>
    </>
  );
}
