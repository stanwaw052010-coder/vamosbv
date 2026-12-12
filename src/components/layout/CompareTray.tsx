"use client";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Scale, X } from "lucide-react";
import type { ProductSummary } from "@/lib/catalog/types";
import { useI18n } from "@/lib/i18n/client";
import { useCompare, useHydrated } from "@/lib/store/client";
import { ButtonLink } from "@/components/ui/Button";

/** Floating tray listing products selected for comparison. */
export function CompareTray() {
  const { d, plural, href, locale } = useI18n();
  const ids = useCompare((s) => s.ids);
  const remove = useCompare((s) => s.remove);
  const clear = useCompare((s) => s.clear);
  const hydrated = useHydrated();
  const pathname = usePathname();
  const [items, setItems] = useState<ProductSummary[]>([]);
  const key = ids.join(",");

  useEffect(() => {
    if (!hydrated || !key) {
      setItems([]);
      return;
    }
    const ctrl = new AbortController();
    fetch(`/api/products?locale=${locale}&ids=${key}`, { signal: ctrl.signal })
      .then((r) => r.json())
      .then((j: { products: ProductSummary[] }) => setItems(j.products))
      .catch(() => {});
    return () => ctrl.abort();
  }, [hydrated, key, locale]);

  const visible = hydrated && ids.length > 0 && !pathname.endsWith("/compare") && !pathname.includes("/checkout");
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: "120%" }}
          animate={{ y: 0 }}
          exit={{ y: "120%" }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="fixed bottom-4 left-1/2 z-[55] w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2"
        >
          <div className="flex items-center gap-3 rounded-full bg-court-900 py-2 pl-4 pr-2 text-chalk shadow-[0_24px_60px_-24px_rgb(18_36_26/0.8)]">
            <Scale className="h-4 w-4 shrink-0 text-optic" strokeWidth={1.6} />
            <p className="hidden text-sm sm:block">{plural(ids.length, d.compare.tray, { n: ids.length })}</p>
            <ul className="flex flex-1 items-center gap-1.5 sm:justify-end">
              {ids.map((id) => {
                const p = items.find((x) => x.id === id);
                return (
                  <li key={id} className="group relative">
                    <span className="block h-10 w-8 overflow-hidden rounded-[3px] bg-chalk">
                      {p?.images[0] && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.images[0]} alt={p.name} className="h-full w-full object-cover" />
                      )}
                    </span>
                    <button type="button" onClick={() => remove(id)} aria-label={`${d.product.removeFromCompare}: ${p?.name ?? ""}`} className="absolute -right-1.5 -top-1.5 hidden h-4 w-4 items-center justify-center rounded-full bg-clay text-chalk group-hover:flex group-focus-within:flex">
                      <X className="h-2.5 w-2.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
            <button type="button" onClick={clear} className="hidden text-xs text-chalk/60 hover:text-chalk sm:block">
              {d.compare.clear}
            </button>
            <ButtonLink href={href("/compare")} variant="accent" size="sm">
              {d.compare.open}
            </ButtonLink>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
