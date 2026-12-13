"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, RotateCcw } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { formatAttrValue } from "@/lib/catalog/attributes";
import { kgToLbs, type StringOption } from "@/lib/stringing/shared";
import { PRIORITIES, profileOf, recommendStrings, type Priority, type StringQuiz } from "@/lib/stringing/finder";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ProductImage } from "@/components/product/ProductImage";
import { RatingBars } from "./parts";
import { cn } from "@/lib/cn";

const ease = [0.16, 1, 0.3, 1] as const;

function Chips<T extends string>({ name, options, value, onToggle, multi }: { name: string; options: { v: T; label: string }[]; value: T[]; onToggle: (v: T) => void; multi?: boolean }) {
  return (
    <div role={multi ? "group" : "radiogroup"} aria-label={name} className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = value.includes(o.v);
        return (
          <button
            key={o.v}
            type="button"
            role={multi ? "checkbox" : "radio"}
            aria-checked={on}
            onClick={() => onToggle(o.v)}
            className={cn(
              "inline-flex min-h-10 items-center gap-1.5 rounded-full border px-4 py-2 text-sm transition-colors",
              on ? "border-court-900 bg-court-900 text-chalk" : "border-line-strong bg-paper hover:border-ink",
            )}
          >
            {on && <Check className="h-3.5 w-3.5 text-optic" strokeWidth={2.4} />}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Four-question string finder. On its own page it links to the booking form; inside the booking
 * form (`onUse`) it hands the chosen string and a starting tension back to the form.
 */
export function StringFinder({ options, onUse, compact }: { options: StringOption[]; onUse?: (option: StringOption, tensionKg: number) => void; compact?: boolean }) {
  const { d, fmt, money, href, locale } = useI18n();
  const f = d.finder;
  const [q, setQ] = useState<StringQuiz>({ priorities: [], arm: "no", breaks: "rarely", level: "club" });
  const [shown, setShown] = useState(false);
  const result = useMemo(() => (shown ? recommendStrings(options, q) : null), [shown, options, q]);

  const togglePriority = (p: Priority) => {
    setShown(false);
    setQ((x) => ({ ...x, priorities: x.priorities.includes(p) ? x.priorities.filter((y) => y !== p) : [...x.priorities, p].slice(-2) }));
  };
  const pick = <K extends keyof StringQuiz>(k: K, v: StringQuiz[K]) => {
    setShown(false);
    setQ((x) => ({ ...x, [k]: v }));
  };

  const questions = (
    <div className={cn("grid gap-7", !compact && "lg:grid-cols-2 lg:gap-x-12")}>
      <fieldset>
        <legend className="mb-1 font-medium">{f.qPriorities}</legend>
        <p className="mb-3 text-sm text-ink-mute">{f.qPrioritiesHint}</p>
        <Chips name={f.qPriorities} multi options={PRIORITIES.map((p) => ({ v: p, label: f.priorities[p] }))} value={q.priorities} onToggle={togglePriority} />
      </fieldset>
      <fieldset>
        <legend className="mb-3 font-medium">{f.qLevel}</legend>
        <Chips name={f.qLevel} options={(["starter", "club", "competitive"] as const).map((v) => ({ v, label: f.levels[v] }))} value={[q.level]} onToggle={(v) => pick("level", v)} />
      </fieldset>
      <fieldset>
        <legend className="mb-3 font-medium">{f.qArm}</legend>
        <Chips name={f.qArm} options={(["no", "sometimes", "yes"] as const).map((v) => ({ v, label: f.arm[v] }))} value={[q.arm]} onToggle={(v) => pick("arm", v)} />
      </fieldset>
      <fieldset>
        <legend className="mb-3 font-medium">{f.qBreaks}</legend>
        <Chips name={f.qBreaks} options={(["rarely", "monthly", "weekly"] as const).map((v) => ({ v, label: f.breaks[v] }))} value={[q.breaks]} onToggle={(v) => pick("breaks", v)} />
      </fieldset>
    </div>
  );

  const t = result?.tension;
  return (
    <div>
      {questions}
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <Button type="button" onClick={() => setShown(true)} variant={shown ? "outline" : "primary"} arrow={!shown}>
          {f.showResults}
        </Button>
        {shown && (
          <button
            type="button"
            className="inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-ink"
            onClick={() => {
              setShown(false);
              setQ({ priorities: [], arm: "no", breaks: "rarely", level: "club" });
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" /> {f.restart}
          </button>
        )}
      </div>

      <AnimatePresence initial={false}>
        {result && (
          <motion.div key="res" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.5, ease }} className="mt-10" aria-live="polite">
            {result.picks.length === 0 ? (
              <p className="rounded-[10px] bg-clay-soft px-5 py-4 text-clay-deep">{f.noStrings}</p>
            ) : (
              <>
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <h3 className="text-xl font-medium tracking-[-0.01em]">{f.resultTitle}</h3>
                  {t && (
                    <p className="rounded-full bg-optic-soft px-4 py-2 text-sm text-court-900">
                      <span className="font-medium">{f.tensionTitle}:</span> {fmt(f.tensionText, { min: t.min, max: t.max, lmin: Math.round(kgToLbs(t.min)), lmax: Math.round(kgToLbs(t.max)) })}
                    </p>
                  )}
                </div>
                <ol className={cn("mt-6 grid gap-4", compact ? "sm:grid-cols-3" : "md:grid-cols-3")}>
                  {result.picks.map((p, i) => (
                    <li key={p.option.id} className={cn("flex flex-col rounded-[12px] border bg-paper p-4", i === 0 ? "border-court-900 ring-1 ring-court-900" : "border-line")}>
                      <div className="flex gap-4">
                        <span className="relative block aspect-[4/5] w-20 shrink-0 overflow-hidden rounded-[6px] bg-sand/60">{p.option.image && <ProductImage src={p.option.image} alt={p.option.name} sizes="80px" />}</span>
                        <div className="min-w-0">
                          {i === 0 && <span className="mb-1.5 inline-block rounded-full bg-optic px-2.5 py-0.5 text-[0.6875rem] font-semibold text-court-950">{f.bestMatch}</span>}
                          <p className="text-xs uppercase tracking-[0.14em] text-ink-mute">{p.option.brand}</p>
                          <p className="font-medium leading-snug">{p.option.name}</p>
                          <p className="text-sm text-ink-mute">{[p.option.material && formatAttrValue("material", p.option.material, locale), p.option.gauge && `${p.option.gauge} mm`].filter(Boolean).join(" · ")}</p>
                        </div>
                      </div>
                      {p.reasons.length > 0 && (
                        <ul className="mt-4 flex flex-wrap gap-1.5">
                          {p.reasons.map((r) => (
                            <li key={r} className="rounded-full bg-court-100 px-2.5 py-1 text-xs text-court-800">{f.stringReasons[r]}</li>
                          ))}
                        </ul>
                      )}
                      <RatingBars ratings={profileOf(p.option)} labels={f.priorities} className="mt-4" />
                      <p className="mt-4 text-sm font-medium tabular">{p.option.priceOnRequest ? d.stringing.perRacketOnRequest : fmt(d.stringing.perRacketPrice, { price: money(p.option.price) })}</p>
                      <div className="mt-auto flex flex-wrap gap-2 pt-4">
                        {onUse ? (
                          <Button type="button" size="sm" variant={i === 0 ? "primary" : "outline"} onClick={() => onUse(p.option, t ? (t.min + t.max) / 2 : 23)}>
                            {f.useString}
                          </Button>
                        ) : (
                          <>
                            <ButtonLink href={`${href("/stringing/book")}?string=${p.option.slug}${t ? `&tension=${(t.min + t.max) / 2}` : ""}`} size="sm" variant={i === 0 ? "primary" : "outline"}>
                              {f.bookWith}
                            </ButtonLink>
                            <Link href={href(`/product/${p.option.slug}`)} className="inline-flex h-9 items-center px-2 text-[0.8125rem] font-medium text-ink-soft hover:text-ink">
                              {f.viewString}
                            </Link>
                          </>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
