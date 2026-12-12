"use client";
import { Heart } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useWishlist, useUI, useHydrated } from "@/lib/store/client";
import { useI18n } from "@/lib/i18n/client";
import { useSession } from "@/components/layout/Providers";
import { cn } from "@/lib/cn";

export function WishlistButton({ productId, className, withLabel = false, name }: { productId: number; className?: string; withLabel?: boolean; name?: string }) {
  const hydrated = useHydrated();
  const active = useWishlist((s) => s.ids.includes(productId)) && hydrated;
  const toggle = useWishlist((s) => s.toggle);
  const toast = useUI((s) => s.toast);
  const user = useSession();
  const { d, href } = useI18n();

  const onClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const adding = !active;
    toggle(productId);
    toast({ message: adding ? d.wishlist.added : d.wishlist.removed, action: adding ? { label: d.toast.view, href: href("/wishlist") } : undefined });
    if (user) void fetch("/api/wishlist", { method: adding ? "POST" : "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ productId }) });
  };
  const label = active ? d.product.removeFromWishlist : d.product.addToWishlist;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={name ? `${label}: ${name}` : label}
      className={cn("inline-flex items-center justify-center gap-2 transition-colors", className)}
    >
      <span className="relative inline-flex">
        <Heart className={cn("h-[18px] w-[18px] transition-all duration-300", active ? "fill-clay stroke-clay" : "")} strokeWidth={1.6} />
        <AnimatePresence>
          {active && (
            <motion.span
              key="burst"
              className="absolute inset-0 rounded-full border border-clay"
              initial={{ scale: 0.6, opacity: 0.8 }}
              animate={{ scale: 2.2, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.6, ease: "easeOut" }}
            />
          )}
        </AnimatePresence>
      </span>
      {withLabel && <span className="text-sm">{label}</span>}
    </button>
  );
}
