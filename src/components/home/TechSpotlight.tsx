"use client";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { useI18n } from "@/lib/i18n/client";
import { ButtonLink } from "@/components/ui/Button";

export type SpotlightSpec = { label: string; value: string; pct: number };
export type SpotlightProduct = { slug: string; name: string; brand: string; image: string; detail: string; specs: SpotlightSpec[] };

const ease = [0.16, 1, 0.3, 1] as const;

export function TechSpotlight({ product }: { product: SpotlightProduct }) {
  const { d, href } = useI18n();
  const reduce = useReducedMotion();
  return (
    <section className="on-dark relative isolate overflow-hidden bg-court-900 py-20 text-chalk sm:py-28">
      <div className="grain absolute inset-0 -z-10" aria-hidden />
      <div aria-hidden className="absolute -left-40 top-1/3 -z-10 h-[40rem] w-[40rem] rounded-full bg-[radial-gradient(circle,rgb(194_209_75/0.12),transparent_60%)]" />
      <div className="container-x grid items-center gap-14 lg:grid-cols-12 lg:gap-10">
        <div className="relative lg:col-span-6">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[10px] bg-court-950">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <motion.img
              src={product.image}
              alt={`${product.brand} ${product.name}`}
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover"
              initial={reduce ? false : { scale: 1.12 }}
              whileInView={{ scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 2, ease }}
            />
            <div className="pointer-events-none absolute inset-4 rounded-[6px] border border-chalk/10" aria-hidden>
              {["left-0 top-0 border-l border-t", "right-0 top-0 border-r border-t", "left-0 bottom-0 border-l border-b", "right-0 bottom-0 border-r border-b"].map((c) => (
                <span key={c} className={`absolute h-5 w-5 border-optic ${c}`} />
              ))}
            </div>
            <span className="t-label absolute bottom-7 left-7 text-chalk/60">{product.brand} · {product.name.replace(product.brand, "").trim()}</span>
          </div>
          <motion.div
            className="absolute -bottom-8 right-4 w-44 overflow-hidden rounded-[8px] border border-chalk/10 bg-court-950 shadow-2xl sm:right-[-1.5rem] sm:w-56"
            initial={reduce ? false : { opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 1.1, delay: 0.3, ease }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={product.detail} alt="" loading="lazy" className="aspect-square w-full object-cover" />
          </motion.div>
        </div>

        <div className="lg:col-span-5 lg:col-start-8">
          <p className="t-eyebrow flex items-center gap-3 text-chalk/60">
            <span className="text-optic">03</span>
            <span className="h-px w-8 bg-chalk/30" />
            {d.home.techEyebrow}
          </p>
          <h2 className="t-heading mt-4 text-[clamp(2rem,4.2vw,3.5rem)]">{d.home.techTitle}</h2>
          <p className="mt-5 max-w-md text-chalk/70">{d.home.techText}</p>
          <dl className="mt-10 space-y-6">
            {product.specs.map((s, i) => (
              <div key={s.label}>
                <div className="flex items-baseline justify-between">
                  <dt className="t-label text-chalk/55">{s.label}</dt>
                  <dd className="font-mono text-lg tabular">{s.value}</dd>
                </div>
                <div className="mt-2.5 h-[3px] overflow-hidden rounded-full bg-chalk/10">
                  <motion.div
                    className="h-full origin-left rounded-full bg-gradient-to-r from-court-500 to-optic"
                    style={{ width: `${s.pct}%` }}
                    initial={reduce ? false : { scaleX: 0 }}
                    whileInView={{ scaleX: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 1.4, delay: 0.2 + i * 0.12, ease }}
                  />
                </div>
              </div>
            ))}
          </dl>
          <div className="mt-11 flex flex-wrap items-center gap-5">
            <ButtonLink href={href(`/product/${product.slug}`)} variant="accent" arrow>
              {d.home.techCta}
            </ButtonLink>
            <Link href={href("/shop/rackets")} className="link-underline text-sm text-chalk/80">
              {d.home.techCompare}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
