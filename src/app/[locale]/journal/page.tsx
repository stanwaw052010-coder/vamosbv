import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { resolveLocale, getI18n } from "@/lib/i18n/server";
import { formatDate } from "@/lib/i18n/format";
import { alternates } from "@/lib/seo";
import { getPosts } from "@/lib/content/posts";
import { PageIntro } from "@/components/lists/PageIntro";
import { PostCard } from "@/components/content/PostCard";

export async function generateMetadata({ params }: PageProps<"/[locale]/journal">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const { d } = getI18n(locale);
  return { title: d.blog.title, description: d.blog.intro, alternates: alternates(locale, "/journal") };
}

export default async function JournalPage({ params }: PageProps<"/[locale]/journal">) {
  const locale = await resolveLocale(params);
  const { d, fmt, href } = getI18n(locale);
  const [lead, ...rest] = await getPosts(locale);
  return (
    <>
      <PageIntro title={d.blog.title} lead={d.blog.intro} crumbs={[{ label: d.product.home, href: href("/") }, { label: d.blog.title }]} />
      <div className="container-x pb-24">
        {!lead ? (
          <p className="rounded-[10px] border border-dashed border-line-strong p-10 text-center text-ink-soft">{d.common.placeholder}</p>
        ) : (
          <>
            <article className="group relative grid overflow-hidden rounded-[14px] bg-court-900 text-chalk lg:grid-cols-12">
              <div className="relative aspect-[4/3] overflow-hidden lg:col-span-7 lg:aspect-auto lg:min-h-[30rem]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={lead.cover.replace(/\/1\.svg$/, "/2.svg")} alt="" className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1.6s] ease-[var(--ease-out-expo)] group-hover:scale-[1.04]" />
              </div>
              <div className="flex flex-col justify-end gap-5 p-7 sm:p-10 lg:col-span-5">
                <p className="t-label text-optic">
                  <time dateTime={lead.publishedAt.toISOString()}>{formatDate(lead.publishedAt, locale)}</time> · {fmt(d.blog.minutes, { n: lead.readingMinutes })}
                  {lead.isDemo && <span className="ml-2 rounded-full border border-chalk/30 px-2 py-0.5 text-chalk/70">{d.common.demo}</span>}
                </p>
                <h2 className="t-display text-[clamp(1.9rem,3.4vw,3rem)]">
                  <Link href={href(`/journal/${lead.slug}`)} className="after:absolute after:inset-0">{lead.title}</Link>
                </h2>
                <p className="max-w-md text-chalk/75">{lead.excerpt}</p>
                <span className="inline-flex items-center gap-2 text-sm font-medium text-optic">
                  {d.blog.readMore}
                  <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </span>
              </div>
            </article>
            {rest.length > 0 && (
              <div className="mt-16 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
                {rest.map((p) => <PostCard key={p.id} post={p} d={d} locale={locale} />)}
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
