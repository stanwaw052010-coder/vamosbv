"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, RotateCcw } from "lucide-react";
import type { ProductSummary } from "@/lib/catalog/types";
import { useI18n } from "@/lib/i18n/client";
import { isJuniorRacket, recommendRackets, type RacketQuiz } from "@/lib/stringing/finder";
import { ButtonLink } from "@/components/ui/Button";
import { ProductImage } from "@/components/product/ProductImage";
import { Price } from "@/components/ui/Price";
import { cn } from "@/lib/cn";

const ease = [0.16, 1, 0.3, 1] as const;
type Key = "who" | "age" | "level" | "swing" | "want" | "arm";

/** One question at a time; children skip straight from age to results. The adult/junior question appears only when junior rackets are in stock. */
export function RacketFinder({ rackets }: { rackets: ProductSummary[] }) {
  const { d, fmt, href } = useI18n();
  const f = d.finder;
  const [q, setQ] = useState<Partial<RacketQuiz>>({});
  const [i, setI] = useState(0);

  const hasJunior = useMemo(() => rackets.some((p) => isJuniorRacket(p) && p.stock > 0), [rackets]);
  const order: Key[] = q.who === "junior" ? ["who", "age"] : [...(hasJunior ? (["who"] as const) : []), "level", "swing", "want", "arm"];
  const done = i >= order.length;
  const key = order[Math.min(i, order.length - 1)];

  const questions: Record<Key, { title: string; options: { v: string | boolean; label: string }[] }> = {
    who: { title: f.qWho, options: (["adult", "junior"] as const).map((v) => ({ v, label: f.who[v] })) },
    age: { title: f.qAge, options: (["4-6", "7-8", "9-10", "11-12"] as const).map((v) => ({ v, label: f.ages[v] })) },
    level: { title: f.qRLevel, options: (["beginner", "improving", "club", "competitive"] as const).map((v) => ({ v, label: f.rlevels[v] })) },
    swing: { title: f.qSwing, options: (["compact", "medium", "full"] as const).map((v) => ({ v, label: f.swings[v] })) },
    want: { title: f.qWant, options: (["power", "control", "spin", "comfort"] as const).map((v) => ({ v, label: f.wants[v] })) },
    arm: { title: f.qRArm, options: [{ v: false, label: f.no }, { v: true, label: f.yes }] },
  };

  const picks = useMemo(() => {
    if (!done) return [];
    const full: RacketQuiz = { who: q.who ?? "adult", age: q.age ?? "9-10", level: q.level ?? "club", swing: q.swing ?? "medium", want: q.want ?? "control", arm: q.arm ?? false };
    return recommendRackets(rackets, full);
  }, [done, q, rackets]);

  const answer = (v: string | boolean) => {
    setQ((x) => ({ ...x, [key]: v }));
    setI((n) => n + 1);
  };

  return (
    <div className="rounded-[14px] border border-line bg-paper p-5 sm:p-8 lg:p-10">
      {!done && (
        <div className="mb-8">
          <div className="flex items-center justify-between text-sm text-ink-mute">
            <span>{fmt(f.progress, { n: i + 1, total: order.length })}</span>
            {i > 0 && (
              <button type="button" onClick={() => setI((n) => n - 1)} className="inline-flex items-center gap-1 hover:text-ink">
                <ChevronLeft className="h-4 w-4" /> {d.common.back}
              </button>
            )}
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-sand">
            <motion.div className="h-full rounded-full bg-court-700" animate={{ width: `${(i / order.length) * 100}%` }} transition={{ duration: 0.5, ease }} />
          </div>
        </div>
      )}

      <AnimatePresence mode="wait" initial={false}>
        {!done ? (
          <motion.fieldset key={key} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.35, ease }}>
            <legend className="t-heading text-[clamp(1.6rem,3.5vw,2.4rem)]">{questions[key].title}</legend>
            <div className="mt-7 grid gap-3 sm:grid-cols-2">
              {questions[key].options.map((o) => {
                const on = q[key] === o.v;
                return (
                  <button
                    key={String(o.v)}
                    type="button"
                    onClick={() => answer(o.v)}
                    className={cn("rounded-[10px] border px-5 py-4 text-left font-medium transition-colors", on ? "border-court-900 bg-court-100/50" : "border-line-strong hover:border-ink hover:bg-ink/[0.02]")}
                  >
                    {o.label}
                  </button>
                );
              })}
            </div>
          </motion.fieldset>
        ) : (
          <motion.div key="results" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease }} aria-live="polite">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="t-heading text-[clamp(1.6rem,3.5vw,2.4rem)]">{f.resultTitle}</h2>
              <button
                type="button"
                onClick={() => {
                  setQ({});
                  setI(0);
                }}
                className="inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-ink"
              >
                <RotateCcw className="h-3.5 w-3.5" /> {f.restart}
              </button>
            </div>
            {picks.length === 0 ? (
              <p className="mt-6 rounded-[10px] bg-clay-soft px-5 py-4 text-clay-deep">{f.noRackets}</p>
            ) : (
              <ol className="mt-8 grid gap-5 md:grid-cols-3">
                {picks.map((p, n) => (
                  <li key={p.product.id} className={cn("flex flex-col overflow-hidden rounded-[12px] border bg-chalk", n === 0 ? "border-court-900 ring-1 ring-court-900" : "border-line")}>
                    <Link href={href(`/product/${p.product.slug}`)} className="group relative block aspect-[4/5] overflow-hidden bg-sand/50">
                      {p.product.images[0] && <ProductImage src={p.product.images[0]} alt={p.product.name} sizes="(min-width: 768px) 30vw, 90vw" className="transition-transform duration-1000 group-hover:scale-[1.03]" />}
                      <span className={cn("absolute left-3 top-3 rounded-full px-2.5 py-1 text-[0.6875rem] font-semibold", n === 0 ? "bg-optic text-court-950" : "bg-paper text-ink-soft")}>{n === 0 ? f.bestMatch : f.alsoGood}</span>
                    </Link>
                    <div className="flex flex-1 flex-col p-4">
                      <p className="text-xs uppercase tracking-[0.14em] text-ink-mute">{p.product.brand}</p>
                      <p className="mt-1 font-medium leading-snug">{p.product.name}</p>
                      <Price price={p.product.price} compareAt={p.product.compareAtPrice} from={p.product.priceVaries} className="mt-1 text-sm" />
                      {p.reasons.length > 0 && (
                        <ul className="mt-3 flex flex-wrap gap-1.5">
                          {p.reasons.map((r) => (
                            <li key={r} className="rounded-full bg-court-100 px-2.5 py-1 text-xs text-court-800">{f.racketReasons[r]}</li>
                          ))}
                        </ul>
                      )}
                      <div className="mt-auto flex flex-wrap gap-2 pt-5">
                        <ButtonLink href={href(`/product/${p.product.slug}`)} size="sm" variant={n === 0 ? "primary" : "outline"}>
                          {f.viewRacket}
                        </ButtonLink>
                        <Link href={`${href("/stringing/book")}?racket=${p.product.slug}`} className="inline-flex h-9 items-center px-2 text-[0.8125rem] font-medium text-ink-soft hover:text-ink">
                          {f.stringIt}
                        </Link>
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
