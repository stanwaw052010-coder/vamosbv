import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { resolveLocale, getI18n } from "@/lib/i18n/server";
import { formatDate } from "@/lib/i18n/format";
import { absolute, alternates, jsonLd } from "@/lib/seo";
import { getPost, getPosts } from "@/lib/content/posts";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Markdown } from "@/components/content/Markdown";
import { PostCard } from "@/components/content/PostCard";
import { site } from "@/config/site";

export async function generateMetadata({ params }: PageProps<"/[locale]/journal/[slug]">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const post = await getPost(locale, (await params).slug);
  if (!post) return {};
  return {
    title: post.title,
    description: post.excerpt,
    alternates: alternates(locale, `/journal/${post.slug}`),
    openGraph: { type: "article", title: post.title, description: post.excerpt, publishedTime: post.publishedAt.toISOString() },
  };
}

export default async function ArticlePage({ params }: PageProps<"/[locale]/journal/[slug]">) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const post = await getPost(locale, slug);
  if (!post) notFound();
  const { d, fmt, href } = getI18n(locale);
  const more = (await getPosts(locale)).filter((p) => p.slug !== slug).slice(0, 3);
  const ld = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.excerpt,
    datePublished: post.publishedAt.toISOString(),
    dateModified: post.updatedAt.toISOString(),
    inLanguage: locale,
    mainEntityOfPage: absolute(href(`/journal/${post.slug}`)),
    publisher: { "@type": "Organization", name: site.name, logo: absolute("/brand/vamos-logo.svg") },
  };
  return (
    <article className="pb-24">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(ld)} />
      <header className="container-x pt-6">
        <Breadcrumbs items={[{ label: d.product.home, href: href("/") }, { label: d.blog.title, href: href("/journal") }, { label: post.title }]} />
        <div className="mx-auto mt-12 max-w-3xl text-center">
          <p className="t-label text-court-600">
            <time dateTime={post.publishedAt.toISOString()}>{formatDate(post.publishedAt, locale)}</time> · {fmt(d.blog.minutes, { n: post.readingMinutes })}
            {post.isDemo && <span className="ml-2 rounded-full border border-line-strong px-2 py-0.5 text-ink-mute">{d.common.demoContent}</span>}
          </p>
          <h1 className="t-display mt-5 text-[clamp(2.3rem,5.5vw,4.5rem)]">{post.title}</h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-ink-soft">{post.excerpt}</p>
        </div>
      </header>
      <div className="container-x mt-12">
        <div className="relative aspect-[16/10] overflow-hidden rounded-[14px] bg-court-900 sm:aspect-[21/9]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={post.cover} alt="" className="h-full w-full object-cover" />
        </div>
      </div>
      <div className="container-x mt-14">
        <div className="mx-auto max-w-[42rem]">
          {!post.translated && <p className="mb-8 rounded-[8px] bg-sand px-4 py-3 text-sm text-ink-soft">{d.blog.translationNote}</p>}
          <Markdown source={post.body} />
          <Link href={href("/journal")} className="mt-12 inline-flex items-center gap-2 text-sm font-medium text-ink-soft hover:text-ink">
            <ArrowLeft className="h-4 w-4" />
            {d.blog.back}
          </Link>
        </div>
      </div>
      {more.length > 0 && (
        <section className="container-x mt-24 border-t border-line pt-14">
          <h2 className="text-2xl font-medium tracking-[-0.02em]">{d.blog.more}</h2>
          <div className="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {more.map((p) => <PostCard key={p.id} post={p} d={d} locale={locale} />)}
          </div>
        </section>
      )}
    </article>
  );
}
