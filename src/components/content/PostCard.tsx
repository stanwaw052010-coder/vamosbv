import Link from "next/link";
import type { PostSummary } from "@/lib/content/posts";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { fmt, formatDate } from "@/lib/i18n/format";
import type { Locale } from "@/lib/i18n/config";
import { lp } from "@/lib/i18n/paths";
import { cn } from "@/lib/cn";

export function PostCard({ post, d, locale, large }: { post: PostSummary; d: Dictionary; locale: Locale; large?: boolean }) {
  return (
    <article className="group relative">
      <div className={cn("relative overflow-hidden rounded-[8px] bg-sand", large ? "aspect-[4/3]" : "aspect-[4/3]")}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={post.cover} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-[1.4s] ease-[var(--ease-out-expo)] group-hover:scale-105" />
        <span className="t-label absolute left-4 top-4 rounded-full bg-paper/90 px-3 py-1 text-ink backdrop-blur">{fmt(d.blog.minutes, { n: post.readingMinutes })}</span>
      </div>
      <p className="t-label mt-5 text-ink-mute">
        <time dateTime={post.publishedAt.toISOString()}>{formatDate(post.publishedAt, locale)}</time>
      </p>
      <h3 className={cn("mt-2 font-medium tracking-[-0.02em]", large ? "text-2xl sm:text-3xl" : "text-xl")}>
        <Link href={lp(locale, `/journal/${post.slug}`)} className="after:absolute after:inset-0">
          <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-left-bottom bg-no-repeat transition-[background-size] duration-700 group-hover:bg-[length:100%_1px]">{post.title}</span>
        </Link>
      </h3>
      <p className="mt-2.5 line-clamp-2 text-[0.9375rem] text-ink-soft">{post.excerpt}</p>
    </article>
  );
}
