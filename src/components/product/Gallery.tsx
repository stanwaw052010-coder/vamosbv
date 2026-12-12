"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useI18n } from "@/lib/i18n/client";
import { ProductImage } from "./ProductImage";
import { cn } from "@/lib/cn";

/** Desktop: thumbnails + main image with cursor-follow zoom. Mobile: swipeable carousel with dots. */
export function Gallery({ images, name, badges }: { images: { url: string; alt: string }[]; name: string; badges?: React.ReactNode }) {
  const { d, fmt } = useI18n();
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const rail = useRef<HTMLUListElement>(null);

  // Keep the mobile carousel position in sync with the dots.
  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    const onScroll = () => setIndex(Math.round(el.scrollLeft / el.clientWidth));
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);
  const goMobile = (i: number) => rail.current?.scrollTo({ left: i * rail.current.clientWidth, behavior: "smooth" });

  if (!images.length) return <div className="aspect-[4/5] rounded-[8px] bg-sand" />;
  const current = images[Math.min(index, images.length - 1)];

  return (
    <div className="lg:grid lg:grid-cols-[5.5rem_1fr] lg:gap-4" role="region" aria-label={d.product.gallery}>
      {/* Thumbnails (desktop) */}
      <ul className="hidden flex-col gap-3 lg:flex">
        {images.map((img, i) => (
          <li key={img.url}>
            <button
              type="button"
              onClick={() => setIndex(i)}
              aria-label={fmt(d.product.showImage, { n: i + 1 })}
              aria-current={i === index}
              className={cn("relative block aspect-[4/5] w-full overflow-hidden rounded-[4px] bg-sand ring-offset-2 ring-offset-chalk transition", i === index ? "ring-2 ring-court-900" : "opacity-70 hover:opacity-100")}
            >
              <ProductImage src={img.url} alt="" sizes="96px" />
            </button>
          </li>
        ))}
      </ul>

      {/* Main image (desktop) */}
      <div
        className="relative hidden aspect-[4/5] cursor-zoom-in overflow-hidden rounded-[8px] bg-sand lg:block"
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
        }}
        onMouseLeave={() => setZoom(null)}
      >
        <AnimatePresence initial={false} mode="popLayout">
          <motion.div key={current.url} className="absolute inset-0" initial={{ opacity: 0, scale: 1.02 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}>
            <div className="absolute inset-0 transition-transform duration-300 ease-out" style={{ transform: zoom ? "scale(1.8)" : "scale(1)", transformOrigin: zoom ? `${zoom.x}% ${zoom.y}%` : "50% 50%" }}>
              <ProductImage src={current.url} alt={current.alt || name} priority sizes="(min-width: 1024px) 50vw, 100vw" />
            </div>
          </motion.div>
        </AnimatePresence>
        {badges && <div className="pointer-events-none absolute left-4 top-4 z-10 flex flex-col items-start gap-1.5">{badges}</div>}
        <span className="t-label absolute bottom-4 right-4 rounded-full bg-paper/80 px-2.5 py-1 text-ink-mute backdrop-blur tabular">
          {index + 1} / {images.length}
        </span>
      </div>

      {/* Carousel (mobile) */}
      <div className="relative -mx-[var(--gutter)] lg:hidden">
        <ul ref={rail} className="scrollbar-none flex snap-x snap-mandatory overflow-x-auto">
          {images.map((img, i) => (
            <li key={img.url} className="relative aspect-[4/5] w-full shrink-0 snap-center bg-sand">
              <ProductImage src={img.url} alt={i === 0 ? img.alt || name : ""} priority={i === 0} sizes="100vw" />
            </li>
          ))}
        </ul>
        {badges && <div className="pointer-events-none absolute left-[var(--gutter)] top-4 flex flex-col items-start gap-1.5">{badges}</div>}
        <div className="absolute inset-x-0 bottom-4 flex justify-center gap-1.5">
          {images.map((img, i) => (
            <button key={img.url} type="button" onClick={() => goMobile(i)} aria-label={fmt(d.product.showImage, { n: i + 1 })} className="p-1">
              <span className={cn("block h-1.5 rounded-full bg-court-900 transition-all duration-300", i === index ? "w-6" : "w-1.5 opacity-30")} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
