"use client";
import { useRef } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { ProductSummary } from "@/lib/catalog/types";
import { ProductCard } from "./ProductCard";
import { useI18n } from "@/lib/i18n/client";

export function ProductRail({ title, products, eyebrow }: { title: string; products: ProductSummary[]; eyebrow?: string }) {
  const { d } = useI18n();
  const ref = useRef<HTMLUListElement>(null);
  const scroll = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: "smooth" });
  if (!products.length) return null;
  return (
    <section className="py-14 sm:py-20">
      <div className="container-x flex items-end justify-between gap-6">
        <div>
          {eyebrow && <p className="t-eyebrow mb-3 text-court-600">{eyebrow}</p>}
          <h2 className="t-heading text-[clamp(1.75rem,3.2vw,2.6rem)]">{title}</h2>
        </div>
        <div className="hidden gap-2 sm:flex">
          <button type="button" onClick={() => scroll(-1)} aria-label={d.common.previous} className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line-strong transition-colors hover:border-ink">
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => scroll(1)} aria-label={d.common.nextSlide} className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line-strong transition-colors hover:border-ink">
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
      <ul ref={ref} className="scrollbar-none mt-9 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-[var(--gutter)] px-[var(--gutter)] sm:gap-5 xl:px-[max(var(--gutter),calc((100vw-96rem)/2+var(--gutter)))]">
        {products.map((p) => (
          <li key={p.id} className="w-[62vw] max-w-[18rem] shrink-0 snap-start sm:w-[34vw] lg:w-[22vw]">
            <ProductCard product={p} sizes="(min-width: 1024px) 22vw, 62vw" />
          </li>
        ))}
      </ul>
    </section>
  );
}
