"use client";
import Link from "next/link";
import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { ButtonLink } from "@/components/ui/Button";

export type HeroProduct = { slug: string; name: string; brand: string; image: string; specs: { label: string; value: string }[] };

const ease = [0.16, 1, 0.3, 1] as const;

/** Perspective court drawn from the logo's geometry: lines converge like the V of the mark. */
function CourtLines() {
  const reduce = useReducedMotion();
  const lines = [
    "M 180 1000 L 640 260",
    "M 1420 1000 L 960 260",
    "M 330 1000 L 700 260",
    "M 1270 1000 L 900 260",
    "M 640 260 L 960 260",
    "M 470 520 L 1130 520",
    "M 800 520 L 800 1000",
    "M 110 1000 L 1490 1000",
  ];
  return (
    <svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full" aria-hidden>
      <defs>
        <linearGradient id="court-fade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f6f5ee" stopOpacity="0" />
          <stop offset=".55" stopColor="#f6f5ee" stopOpacity=".1" />
          <stop offset="1" stopColor="#f6f5ee" stopOpacity=".22" />
        </linearGradient>
      </defs>
      {lines.map((d, i) => (
        <motion.path
          key={d}
          d={d}
          fill="none"
          stroke="url(#court-fade)"
          strokeWidth={i === 7 ? 3 : 2}
          initial={reduce ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 2.2, delay: 0.3 + i * 0.08, ease }}
        />
      ))}
      {/* net */}
      <motion.path d="M 560 390 L 1040 390" stroke="#f6f5ee" strokeOpacity=".16" strokeWidth="1.5" strokeDasharray="3 5" initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.6, delay: 1, ease }} />
    </svg>
  );
}

export function Hero({ product }: { product: HeroProduct | null }) {
  const { d, href } = useI18n();
  const reduce = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const racketY = useTransform(scrollYProgress, [0, 1], ["0%", reduce ? "0%" : "18%"]);
  const racketR = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : 8]);
  const textY = useTransform(scrollYProgress, [0, 1], ["0%", reduce ? "0%" : "22%"]);
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, 0]);

  return (
    <section ref={ref} className="on-dark relative isolate overflow-hidden bg-court-950 text-chalk">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(120%_80%_at_70%_20%,#2a4f3b_0%,#1a3125_40%,#12241a_75%)]" />
      <div className="absolute inset-0 -z-10 opacity-90">
        <CourtLines />
      </div>
      <motion.div
        aria-hidden
        className="absolute right-[-12%] top-[8%] -z-10 aspect-square w-[70vw] max-w-[60rem] rounded-full bg-[radial-gradient(circle,rgb(194_209_75/0.28)_0%,rgb(194_209_75/0)_62%)]"
        initial={reduce ? false : { scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 2.4, ease }}
      />
      <div className="grain absolute inset-0 -z-10" aria-hidden />

      <div className="container-x relative grid min-h-[max(40rem,min(100svh,64rem))] items-center gap-6 pb-28 pt-[calc(var(--header-h)+3rem)] lg:grid-cols-12 lg:pb-24">
        <motion.div style={{ y: textY, opacity: fade }} className="relative z-10 lg:col-span-7">
          <motion.p className="t-eyebrow flex items-center gap-3 text-chalk/70" initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.2, ease }}>
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-optic opacity-60 motion-reduce:hidden" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-optic" />
            </span>
            {d.home.heroEyebrow}
          </motion.p>
          <h1 className="t-display mt-7 text-[clamp(3.1rem,9.2vw,9.25rem)]">
            {[d.home.heroTitleA, d.home.heroTitleB].map((line, i) => (
              <span key={i} className="block overflow-hidden pb-[0.06em]">
                <motion.span className="block" initial={reduce ? false : { y: "108%" }} animate={{ y: "0%" }} transition={{ duration: 1.15, delay: 0.25 + i * 0.12, ease }}>
                  {line}
                </motion.span>
              </span>
            ))}
            <span className="block overflow-hidden pb-[0.12em]">
              <motion.span className="t-accent block text-optic" initial={reduce ? false : { y: "108%" }} animate={{ y: "0%" }} transition={{ duration: 1.15, delay: 0.5, ease }}>
                {d.home.heroAccent}
              </motion.span>
            </span>
          </h1>
          <motion.p className="mt-7 max-w-[34rem] text-[1.0625rem] leading-relaxed text-chalk/75 sm:text-lg" initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.75, ease }}>
            {d.home.heroText}
          </motion.p>
          <motion.div className="mt-10 flex flex-wrap gap-3" initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.9, ease }}>
            <ButtonLink href={href("/shop")} variant="accent" size="lg" arrow>
              {d.home.heroCta}
            </ButtonLink>
            <ButtonLink href={href("/shop?sort=newest")} variant="outline-light" size="lg">
              {d.home.heroCtaAlt}
            </ButtonLink>
          </motion.div>
        </motion.div>

        {product && (
          <div className="relative -mx-[var(--gutter)] h-[min(78vw,30rem)] sm:h-[34rem] lg:col-span-5 lg:mx-0 lg:h-[min(80svh,46rem)]">
            <motion.div style={{ y: racketY, rotate: racketR }} className="absolute inset-0">
              <motion.div
                className="absolute inset-0"
                initial={reduce ? false : { opacity: 0, y: 60, rotate: 10 }}
                animate={{ opacity: 1, y: 0, rotate: 0 }}
                transition={{ duration: 1.6, delay: 0.35, ease }}
              >
                <motion.img
                  src={product.image}
                  alt={`${product.brand} ${product.name}`}
                  className="h-full w-full object-contain"
                  animate={reduce ? undefined : { y: [0, -14, 0] }}
                  transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
                  fetchPriority="high"
                />
              </motion.div>
            </motion.div>
            {/* Spec callouts — the "technological" layer of the hero */}
            <ul className="pointer-events-none absolute inset-0 hidden sm:block">
              {product.specs.slice(0, 3).map((s, i) => {
                const pos = [
                  "left-[2%] top-[18%]",
                  "right-[0%] top-[44%] text-right flex-row-reverse",
                  "left-[6%] bottom-[16%]",
                ][i];
                return (
                  <motion.li
                    key={s.label}
                    className={`absolute flex items-center gap-3 ${pos}`}
                    initial={reduce ? false : { opacity: 0, x: i === 1 ? 16 : -16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.9, delay: 1.3 + i * 0.15, ease }}
                  >
                    <span className="rounded-[4px] border border-chalk/15 bg-court-950/55 px-3 py-2 backdrop-blur-md">
                      <span className="t-label block text-chalk/55">{s.label}</span>
                      <span className="mt-0.5 block font-mono text-[0.95rem] text-chalk">{s.value}</span>
                    </span>
                    <span className="h-px w-10 bg-gradient-to-r from-optic/80 to-optic/0" />
                    <span className="h-1.5 w-1.5 rounded-full bg-optic shadow-[0_0_0_4px_rgb(194_209_75/0.2)]" />
                  </motion.li>
                );
              })}
            </ul>
            <motion.div initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.8, duration: 1 }} className="absolute bottom-0 right-[var(--gutter)] lg:right-0">
              <Link href={href(`/product/${product.slug}`)} className="group pointer-events-auto flex items-center gap-3 rounded-full border border-chalk/15 bg-court-950/40 py-1.5 pl-4 pr-1.5 text-sm backdrop-blur-md transition-colors hover:border-optic">
                <span>
                  <span className="text-chalk/55">{product.brand}</span> {product.name.replace(product.brand, "").trim()}
                </span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-optic text-court-950 transition-transform duration-500 group-hover:rotate-45">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </Link>
            </motion.div>
          </div>
        )}
      </div>

      <motion.div style={{ opacity: fade }} className="container-x absolute inset-x-0 bottom-7 hidden items-center gap-3 text-chalk/50 lg:flex">
        <span className="relative inline-flex h-9 w-5 justify-center rounded-full border border-chalk/30">
          <motion.span className="mt-1.5 h-1.5 w-1 rounded-full bg-optic" animate={reduce ? undefined : { y: [0, 12, 0], opacity: [1, 0.2, 1] }} transition={{ duration: 2, repeat: Infinity }} />
        </span>
        <span className="t-label">{d.home.scroll}</span>
        <ArrowDown className="h-3.5 w-3.5" />
      </motion.div>
    </section>
  );
}
