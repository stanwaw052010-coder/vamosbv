import { BadgeCheck } from "lucide-react";
import type { Review } from "@/lib/db/schema";
import type { Locale } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";
import { formatDate } from "@/lib/i18n/format";
import { Stars } from "@/components/ui/Rating";
import { ReviewForm } from "./ReviewForm";

export function Reviews({ reviews, locale, productId, slug }: { reviews: Review[]; locale: Locale; productId: number; slug: string }) {
  const { d, plural, fmt } = getI18n(locale);
  const n = reviews.length;
  const avg = n ? reviews.reduce((a, r) => a + r.rating, 0) / n : 0;
  const dist = [5, 4, 3, 2, 1].map((s) => ({ s, c: reviews.filter((r) => r.rating === s).length }));
  return (
    <section id="reviews" className="scroll-mt-28" aria-labelledby="reviews-title">
      <div className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <h2 id="reviews-title" className="t-heading text-[clamp(1.75rem,3vw,2.4rem)]">{d.reviews.title}</h2>
          {n > 0 ? (
            <div className="mt-6">
              <p className="flex items-end gap-3">
                <span className="t-display text-6xl tabular">{avg.toFixed(1)}</span>
                <span className="pb-2">
                  <Stars value={avg} size={16} className="text-court-700" />
                  <span className="mt-1 block text-sm text-ink-mute">{plural(n, d.reviews.basedOn, { n })}</span>
                </span>
              </p>
              <span className="sr-only">{fmt(d.reviews.ratingLabel, { n: avg.toFixed(1) })}</span>
              <ul className="mt-6 space-y-2">
                {dist.map(({ s, c }) => (
                  <li key={s} className="flex items-center gap-3 text-sm">
                    <span className="w-3 tabular text-ink-mute">{s}</span>
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
                      <span className="block h-full rounded-full bg-court-700" style={{ width: `${(c / n) * 100}%` }} />
                    </span>
                    <span className="w-6 text-right tabular text-ink-mute">{c}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="mt-6">
              <p className="font-medium">{d.reviews.none}</p>
              <p className="mt-1 text-sm text-ink-mute">{d.reviews.noneHint}</p>
            </div>
          )}
          <div className="mt-8">
            <ReviewForm productId={productId} slug={slug} />
          </div>
        </div>
        {n > 0 && (
        <ul className="divide-y divide-line border-y border-line lg:col-span-7 lg:col-start-6">
          {reviews.map((r) => (
            <li key={r.id} className="py-7">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <Stars value={r.rating} className="text-court-700" />
                <span className="sr-only">{fmt(d.reviews.ratingLabel, { n: r.rating })}</span>
                <span className="text-sm font-medium">{r.authorName}</span>
                {r.verifiedPurchase && (
                  <span className="inline-flex items-center gap-1 text-xs text-court-600">
                    <BadgeCheck className="h-3.5 w-3.5" /> {d.reviews.verified}
                  </span>
                )}
                <time className="ml-auto text-xs text-ink-mute" dateTime={r.createdAt.toISOString()}>
                  {formatDate(r.createdAt, locale)}
                </time>
              </div>
              {r.title && <p className="mt-3 font-medium">{r.title}</p>}
              <p className="mt-2 whitespace-pre-line text-[0.9375rem] leading-relaxed text-ink-soft" lang={r.locale}>
                {r.body}
              </p>
            </li>
          ))}
        </ul>
        )}
      </div>
    </section>
  );
}
