"use client";
import Link from "next/link";
import { Heart } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { useHydrated, useWishlist } from "@/lib/store/client";
import { useSession } from "@/components/layout/Providers";
import { ProductGrid } from "@/components/product/ProductGrid";
import { ButtonLink } from "@/components/ui/Button";
import { useProducts } from "./useProducts";

export function WishlistView() {
  const { d, plural, href, locale } = useI18n();
  const hydrated = useHydrated();
  const ids = useWishlist((s) => s.ids);
  const user = useSession();
  const ordered = [...ids].reverse();
  const { products, loading } = useProducts(ordered, locale, hydrated);

  return (
    <div className="container-x pb-24">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <p className="text-sm text-ink-soft tabular">{hydrated ? plural(ids.length, d.wishlist.count, { n: ids.length }) : d.common.loading}</p>
        {!user && hydrated && ids.length > 0 && (
          <p className="text-sm text-ink-mute">
            <Link href={href("/account/login?next=" + encodeURIComponent(`/${locale}/wishlist`))} className="font-medium text-ink underline underline-offset-4">
              {d.account.login}
            </Link>{" "}
            — {d.wishlist.syncNote}
          </p>
        )}
      </div>
      {!hydrated || (loading && ids.length > 0) ? (
        <ul className="mt-10 grid grid-cols-2 gap-x-3 gap-y-9 sm:gap-x-5 md:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: Math.min(4, Math.max(ids.length, 4)) }).map((_, i) => (
            <li key={i} className="aspect-[4/5] animate-pulse rounded-[6px] bg-sand" />
          ))}
        </ul>
      ) : products.length ? (
        <ProductGrid products={products} className="mt-10" />
      ) : (
        <div className="flex flex-col items-center py-24 text-center">
          <span className="relative inline-flex h-20 w-20 items-center justify-center rounded-full bg-sand">
            <Heart className="h-8 w-8 text-clay" strokeWidth={1.4} />
          </span>
          <p className="mt-6 text-lg font-medium">{d.wishlist.empty}</p>
          <p className="mt-2 max-w-xs text-sm text-ink-mute">{d.wishlist.emptyHint}</p>
          <ButtonLink href={href("/shop")} className="mt-8" arrow>
            {d.cart.continue}
          </ButtonLink>
        </div>
      )}
    </div>
  );
}
