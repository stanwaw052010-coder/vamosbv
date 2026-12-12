"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, Star } from "lucide-react";
import { submitReview, type ReviewState } from "@/app/actions/reviews";
import { useI18n } from "@/lib/i18n/client";
import { useSession } from "@/components/layout/Providers";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

export function ReviewForm({ productId, slug }: { productId: number; slug: string }) {
  const { d, fmt, href, locale } = useI18n();
  const user = useSession();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [state, action, pending] = useActionState<ReviewState, FormData>(submitReview, {});

  if (!user)
    return (
      <p className="rounded-[8px] border border-dashed border-line-strong px-5 py-4 text-sm text-ink-soft">
        <Link href={href(`/account/login?next=${encodeURIComponent(`/${locale}/product/${slug}#reviews`)}`)} className="font-medium text-ink underline underline-offset-4">
          {d.account.login}
        </Link>{" "}
        — {d.reviews.loginToReview}
      </p>
    );

  if (state.ok)
    return (
      <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-3 rounded-[8px] bg-court-100 px-5 py-4 text-sm text-court-900" role="status">
        <CheckCircle2 className="h-5 w-5 text-court-600" /> {d.reviews.submitted}
      </motion.p>
    );

  return (
    <div>
      {!open && (
        <Button variant="outline" onClick={() => setOpen(true)}>
          {d.reviews.write}
        </Button>
      )}
      <AnimatePresence>
        {open && (
          <motion.form
            action={action}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
            noValidate
          >
            <div className="space-y-5 rounded-[10px] border border-line bg-paper p-5 sm:p-7">
              <input type="hidden" name="productId" value={productId} />
              <input type="hidden" name="locale" value={locale} />
              <input type="hidden" name="rating" value={rating || ""} />
              <fieldset>
                <legend className="mb-2 text-sm font-medium">{d.reviews.rating}</legend>
                <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRating(n)}
                      onMouseEnter={() => setHover(n)}
                      aria-label={fmt(d.reviews.ratingLabel, { n })}
                      aria-pressed={rating === n}
                      className="p-0.5"
                    >
                      <Star className={cn("h-7 w-7 transition-colors", (hover || rating) >= n ? "fill-court-700 stroke-court-700" : "stroke-line-strong")} strokeWidth={1.4} />
                    </button>
                  ))}
                </div>
                {state.errors?.rating && <p className="mt-1.5 text-sm text-clay" role="alert">{d.reviews.errors.rating}</p>}
              </fieldset>
              <div className="grid gap-5 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium">{d.reviews.name}</span>
                  <input name="name" required maxLength={60} defaultValue={user.name.split(" ")[0]} className="field" autoComplete="nickname" />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium">
                    {d.reviews.reviewTitle} <span className="font-normal text-ink-mute">({d.common.optional})</span>
                  </span>
                  <input name="title" maxLength={120} className="field" />
                </label>
              </div>
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium">{d.reviews.body}</span>
                <textarea name="body" required minLength={20} maxLength={3000} rows={5} className="field" aria-invalid={state.errors?.body || undefined} />
                {state.errors?.body && <span className="mt-1.5 block text-sm text-clay" role="alert">{d.reviews.errors.body}</span>}
              </label>
              {state.errors?.duplicate && <p className="text-sm text-clay" role="alert">{d.reviews.duplicate}</p>}
              <div className="flex flex-wrap items-center justify-between gap-4">
                <p className="text-xs text-ink-mute">{d.reviews.moderationNote}</p>
                <Button type="submit" disabled={pending}>
                  {pending ? d.common.loading : d.reviews.submit}
                </Button>
              </div>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}
