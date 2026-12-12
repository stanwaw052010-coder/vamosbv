"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { ProductSummary } from "@/lib/catalog/types";
import { useI18n } from "@/lib/i18n/client";
import { ProductCard } from "@/components/product/ProductCard";
import { ButtonLink } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

type Tab = { id: string; label: string; products: ProductSummary[]; href: string };

export function ProductTabs({ tabs }: { tabs: Tab[] }) {
  const { d } = useI18n();
  const visibleTabs = tabs.filter((t) => t.products.length > 0);
  const [active, setActive] = useState(visibleTabs[0]?.id);
  const tab = visibleTabs.find((t) => t.id === active) ?? visibleTabs[0];
  if (!tab) return null;
  return (
    <section className="py-16 sm:py-24">
      <div className="container-x flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="t-eyebrow mb-4 flex items-center gap-3 text-ink-soft">
            <span className="text-court-600">02</span>
            <span className="h-px w-8 bg-ink/25" />
            {d.home.productsEyebrow}
          </p>
          <h2 className="t-heading text-[clamp(2rem,4.4vw,3.6rem)]">{d.home.productsTitle}</h2>
        </div>
        <div role="tablist" aria-label={d.home.productsTitle} className="flex gap-1 rounded-full border border-line-strong p-1">
          {visibleTabs.map((t) => (
            <button
              key={t.id}
              role="tab"
              type="button"
              aria-selected={t.id === tab.id}
              aria-controls={`panel-${t.id}`}
              id={`tab-${t.id}`}
              onClick={() => setActive(t.id)}
              className={cn("relative rounded-full px-4 py-2 text-sm transition-colors sm:px-5", t.id === tab.id ? "text-chalk" : "text-ink-soft hover:text-ink")}
            >
              {t.id === tab.id && <motion.span layoutId="tab-pill" className="absolute inset-0 rounded-full bg-court-900" transition={{ type: "spring", stiffness: 380, damping: 32 }} />}
              <span className="relative">{t.label}</span>
            </button>
          ))}
        </div>
      </div>
      <AnimatePresence mode="wait">
        <motion.div
          key={tab.id}
          id={`panel-${tab.id}`}
          role="tabpanel"
          aria-labelledby={`tab-${tab.id}`}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        >
          <ul className="scrollbar-none mt-10 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-[var(--gutter)] px-[var(--gutter)] sm:gap-4 lg:container-x lg:grid lg:grid-cols-4 lg:gap-x-5 lg:gap-y-12 lg:overflow-visible">
            {tab.products.slice(0, 8).map((p, i) => (
              <li key={p.id} className="w-[68vw] max-w-[19rem] shrink-0 snap-start sm:w-[40vw] lg:w-auto lg:max-w-none">
                <ProductCard product={p} priority={i < 2} sizes="(min-width: 1024px) 25vw, 68vw" />
              </li>
            ))}
          </ul>
        </motion.div>
      </AnimatePresence>
      <div className="container-x mt-10 flex justify-center lg:mt-14">
        <ButtonLink href={tab.href} variant="outline" arrow>
          {d.common.viewAll}
        </ButtonLink>
      </div>
    </section>
  );
}
