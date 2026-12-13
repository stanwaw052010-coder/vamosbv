import type { Metadata } from "next";
import Link from "next/link";
import { count, desc, eq } from "drizzle-orm";
import { db, schema as s } from "@/lib/db";
import { requireStaff } from "@/lib/auth/session";
import { AdminPage, Empty, Flash, Pill, dt } from "@/components/admin/ui";
import { Submit } from "@/components/admin/client";
import { moderateReview } from "@/app/admin/actions/catalog";

export const metadata: Metadata = { title: "Reviews" };
const TABS = ["pending", "approved", "rejected"] as const;

export default async function Reviews({ searchParams }: PageProps<"/admin/reviews">) {
  await requireStaff();
  const sp = await searchParams;
  const tab = TABS.find((t) => t === sp.status) ?? "pending";
  const counts = new Map((await db.select({ st: s.reviews.status, n: count() }).from(s.reviews).groupBy(s.reviews.status).all()).map((r) => [r.st, r.n]));
  const rows = await db
    .select({ r: s.reviews, product: s.products.name, productId: s.products.id, slug: s.products.slug })
    .from(s.reviews)
    .innerJoin(s.products, eq(s.products.id, s.reviews.productId))
    .where(eq(s.reviews.status, tab))
    .orderBy(desc(s.reviews.createdAt))
    .limit(100)
    .all();
  return (
    <AdminPage title="Reviews" description="Customer reviews appear in the store only after approval. Reviews from customers who bought the product are marked “verified”.">
      <Flash sp={sp} />
      <nav className="mb-5 flex gap-1.5">
        {TABS.map((t) => (
          <Link key={t} href={`/admin/reviews?status=${t}`} className={`rounded-full px-3 py-1.5 text-sm capitalize ${tab === t ? "bg-court-900 text-chalk" : "border border-line text-ink-soft hover:border-ink"}`}>
            {t} <span className="ml-1 opacity-60">{counts.get(t) ?? 0}</span>
          </Link>
        ))}
      </nav>
      {rows.length ? (
        <ul className="space-y-3">
          {rows.map(({ r, product, productId, slug }) => (
            <li key={r.id} className="rounded-[10px] border border-line bg-paper p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm"><span className="text-optic-deep tracking-[0.1em]" aria-label={`${r.rating} of 5`}>{"★".repeat(r.rating)}<span className="text-line-strong">{"★".repeat(5 - r.rating)}</span></span> <span className="ml-2 font-medium">{r.title}</span></p>
                  <p className="mt-1 text-xs text-ink-mute">{r.authorName} · {dt(r.createdAt)} · {r.locale.toUpperCase()} · on <Link href={`/admin/products/${productId}`} className="underline">{product}</Link> <a href={`/${r.locale}/product/${slug}#reviews`} target="_blank" className="ml-1">↗</a></p>
                </div>
                {r.verifiedPurchase ? <Pill tone="green">verified purchase</Pill> : <Pill>not verified</Pill>}
              </div>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink-soft">{r.body}</p>
              <form action={moderateReview} className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
                <input type="hidden" name="id" value={r.id} />
                <input type="hidden" name="back" value={`/admin/reviews?status=${tab}`} />
                {tab !== "approved" && <Submit size="sm" name="op" value="approved">Approve</Submit>}
                {tab !== "rejected" && <Submit size="sm" variant="outline" name="op" value="rejected">Reject</Submit>}
                {tab !== "pending" && <Submit size="sm" variant="ghost" name="op" value="pending">Back to pending</Submit>}
                <Submit size="sm" variant="ghost" name="op" value="delete" confirm="Delete this review permanently?">Delete</Submit>
              </form>
            </li>
          ))}
        </ul>
      ) : (
        <Empty>No {tab} reviews.</Empty>
      )}
    </AdminPage>
  );
}
