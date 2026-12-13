import Link from "next/link";
import type { PostSummary } from "@/lib/content/posts";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import { lp } from "@/lib/i18n/paths";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { PostCard } from "@/components/content/PostCard";

export function Journal({ d, locale, posts, index = "05" }: { d: Dictionary; locale: Locale; posts: PostSummary[]; index?: string }) {
  if (!posts.length) return null;
  return (
    <section className="container-x py-16 sm:py-24">
      <SectionHeading
        index={index}
        eyebrow={d.home.journalEyebrow}
        title={d.home.journalTitle}
        action={
          <Link href={lp(locale, "/journal")} className="link-underline text-sm font-medium">
            {d.common.viewAll}
          </Link>
        }
      />
      <div className="mt-12 grid gap-x-6 gap-y-12 md:grid-cols-3">
        {posts.slice(0, 3).map((p, i) => (
          <Reveal key={p.id} delay={i * 0.08}>
            <PostCard post={p} d={d} locale={locale} />
          </Reveal>
        ))}
      </div>
    </section>
  );
}
