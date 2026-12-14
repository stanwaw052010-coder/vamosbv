"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { ArrowDown, ArrowUpRight, Snowflake } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { ButtonLink } from "@/components/ui/Button";
import { RacketModel } from "./RacketModel";
import { QuickBookTrigger } from "@/components/stringing/QuickBooking";
import { Snowfall } from "@/components/festive/Snowfall";
import type { Festive } from "@/lib/festive";
import { cn } from "@/lib/cn";

const SNOW_KEY = "vamos:snow";

/** New Year greeting with the countdown, and the visitor's own snow switch (remembered on this device). */
function FestiveBadge({ festive, snow, onToggle, canSnow }: { festive: NonNullable<Festive>; snow: boolean; onToggle: () => void; canSnow: boolean }) {
  const { d, fmt, plural } = useI18n();
  const f = d.festive;
  const text = festive.phase === "before" ? `${fmt(f.before, { year: festive.year })} · ${plural(festive.days, f.countdown, { year: festive.year })}` : fmt(f.after, { year: festive.year });
  return (
    <span className="inline-flex max-w-full items-center gap-2.5 rounded-full border border-chalk/15 bg-chalk/[0.06] py-1 pl-3.5 pr-1 text-[0.8125rem] text-chalk/90 backdrop-blur-sm">
      <Snowflake className="h-4 w-4 shrink-0 text-optic" strokeWidth={1.8} aria-hidden />
      <span className="truncate">{text}</span>
      {canSnow ? (
        <button
          type="button"
          onClick={onToggle}
          aria-pressed={snow}
          aria-label={snow ? f.snowOff : f.snowOn}
          title={snow ? f.snowOff : f.snowOn}
          className={cn("inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-colors", snow ? "border-optic bg-optic text-court-950" : "border-chalk/25 text-chalk/70 hover:border-chalk/60")}
        >
          <Snowflake className="h-3.5 w-3.5" strokeWidth={2} />
        </button>
      ) : (
        <span className="w-2" />
      )}
    </span>
  );
}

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

export function Hero({ festive = null, stringing = false }: { festive?: Festive; stringing?: boolean }) {
  const { d, href } = useI18n();
  const reduce = useReducedMotion();
  // Snow starts after hydration, never with reduced motion, and stays off once the visitor turns it off.
  const [snow, setSnow] = useState(false);
  useEffect(() => {
    if (festive && !reduce) setSnow(localStorage.getItem(SNOW_KEY) !== "off");
  }, [festive, reduce]);
  const toggleSnow = () =>
    setSnow((on) => {
      localStorage.setItem(SNOW_KEY, on ? "off" : "on");
      return !on;
    });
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
        <motion.div style={{ y: textY, opacity: fade }} className="relative z-30 lg:col-span-7">
          {festive && (
            <motion.div className="mb-7" initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.1, ease }}>
              <FestiveBadge festive={festive} snow={snow} onToggle={toggleSnow} canSnow={!reduce} />
            </motion.div>
          )}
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
            {/* Stringing on: booking a restring is the first action (two clicks: this, then "Book"). */}
            {stringing ? (
              <>
                <QuickBookTrigger />
                <ButtonLink href={href("/shop")} variant="outline-light" size="lg">
                  {d.home.heroCta}
                </ButtonLink>
              </>
            ) : (
              <>
                <ButtonLink href={href("/shop")} variant="accent" size="lg" arrow>
                  {d.home.heroCta}
                </ButtonLink>
                <ButtonLink href={href("/shop?sort=newest")} variant="outline-light" size="lg">
                  {d.home.heroCtaAlt}
                </ButtonLink>
              </>
            )}
          </motion.div>
        </motion.div>

        {/* The store's 3D racket: turns on its own, and with a drag or the arrow keys. */}
        <div className="relative -mx-[var(--gutter)] h-[min(112vw,34rem)] sm:h-[38rem] lg:col-span-5 lg:mx-0 lg:h-[min(84svh,48rem)]">
          <RacketModel parallax={{ y: racketY, rotate: racketR }} />
          <motion.div initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.8, duration: 1 }} className="absolute bottom-0 right-[var(--gutter)] lg:right-0">
            <Link href={href("/racket-finder")} className="group pointer-events-auto flex items-center gap-3 rounded-full border border-chalk/15 bg-court-950/40 py-1.5 pl-4 pr-1.5 text-sm backdrop-blur-md transition-colors hover:border-optic">
              <span>{d.home.racketFinderCta}</span>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-optic text-court-950 transition-transform duration-500 group-hover:rotate-45">
                <ArrowUpRight className="h-4 w-4" />
              </span>
            </Link>
          </motion.div>
        </div>
      </div>

      {festive && snow && <Snowfall className="pointer-events-none absolute inset-0 z-20 h-full w-full" />}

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
