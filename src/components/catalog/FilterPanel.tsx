"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronDown } from "lucide-react";
import type { Facet } from "@/lib/catalog/types";
import { useI18n } from "@/lib/i18n/client";
import { useCatalogNav } from "./CatalogNav";
import { RangeFacet } from "./RangeFacet";
import { cn } from "@/lib/cn";

const PILL_KEYS = new Set(["size", "grip", "headSize", "stringPattern", "pack", "length", "gauge", "ballsPerTube"]);
const OPEN_BY_DEFAULT = 4;

export function FilterPanel({ facets, idPrefix = "f" }: { facets: Facet[]; idPrefix?: string }) {
  const { d } = useI18n();
  const { update } = useCatalogNav();
  const toggles = facets.filter((f) => f.type === "toggle");
  const groups = facets.filter((f) => f.type !== "toggle");

  const setList = (key: string, selected: string[], value: string) => {
    const next = selected.includes(value) ? selected.filter((v) => v !== value) : [...selected, value];
    update({ [key]: next.join(",") || null });
  };

  return (
    <div className="divide-y divide-line">
      {toggles.length > 0 && (
        <div className="space-y-1 pb-5">
          {toggles.map((f) =>
            f.type === "toggle" ? (
              <label key={f.key} className="flex cursor-pointer items-center justify-between gap-3 py-1.5 text-[0.9375rem]">
                <span>
                  {f.label} <span className="text-ink-mute tabular">({f.count})</span>
                </span>
                <span className="relative inline-flex">
                  <input type="checkbox" className="peer sr-only" checked={f.selected} onChange={() => update({ [f.key]: f.selected ? null : "1" })} />
                  <span className="h-6 w-10 rounded-full bg-line-strong transition-colors peer-checked:bg-court-700 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-court-600" />
                  <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-paper shadow transition-transform peer-checked:translate-x-4" />
                </span>
              </label>
            ) : null,
          )}
        </div>
      )}
      {groups.map((f, i) => (
        <Section key={f.key} title={f.label} count={f.type === "enum" ? f.selected.length : f.type === "range" && f.selected ? 1 : 0} defaultOpen={i < OPEN_BY_DEFAULT || (f.type === "enum" ? f.selected.length > 0 : !!(f.type === "range" && f.selected))} id={`${idPrefix}-${f.key}`}>
          {f.type === "range" ? (
            <RangeFacet
              min={f.min}
              max={f.max}
              unit={f.unit}
              value={f.selected}
              labels={{ min: `${f.label} — ${d.catalog.min}`, max: `${f.label} — ${d.catalog.max}` }}
              onCommit={(v) => update({ [f.key]: v ? `${v[0]}-${v[1]}` : null })}
            />
          ) : f.type === "enum" && f.key === "colorFamily" ? (
            <ul className="flex flex-wrap gap-2.5">
              {f.options.map((o) => {
                const on = f.selected.includes(o.value);
                return (
                  <li key={o.value}>
                    <button
                      type="button"
                      onClick={() => setList(f.key, f.selected, o.value)}
                      aria-pressed={on}
                      title={`${o.label} (${o.count})`}
                      disabled={!o.count && !on}
                      className={cn("relative h-8 w-8 rounded-full border border-line-strong transition-transform hover:scale-110 disabled:opacity-30", on && "ring-2 ring-court-700 ring-offset-2 ring-offset-chalk")}
                      style={{ background: o.swatch }}
                    >
                      <span className="sr-only">{o.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : f.type === "enum" && PILL_KEYS.has(f.key) ? (
            <ul className="flex flex-wrap gap-1.5">
              {f.options.map((o) => {
                const on = f.selected.includes(o.value);
                return (
                  <li key={o.value}>
                    <button
                      type="button"
                      onClick={() => setList(f.key, f.selected, o.value)}
                      aria-pressed={on}
                      disabled={!o.count && !on}
                      className={cn(
                        "min-w-11 rounded-full border px-3 py-1.5 text-[0.8125rem] tabular transition-colors disabled:opacity-35",
                        on ? "border-court-900 bg-court-900 text-chalk" : "border-line-strong hover:border-ink",
                      )}
                    >
                      {o.label}
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : f.type === "enum" ? (
            <ul className="space-y-0.5">
              {f.options.map((o) => {
                const on = f.selected.includes(o.value);
                return (
                  <li key={o.value}>
                    <label className={cn("group flex cursor-pointer items-center gap-3 rounded-[4px] py-1.5 text-[0.9375rem]", !o.count && !on && "opacity-40")}>
                      <input type="checkbox" className="peer sr-only" checked={on} disabled={!o.count && !on} onChange={() => setList(f.key, f.selected, o.value)} />
                      <span className="inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[4px] border border-line-strong bg-paper transition-colors group-hover:border-ink peer-checked:border-court-900 peer-checked:bg-court-900 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-court-600">
                        {on && <Check className="h-3 w-3 text-chalk" strokeWidth={3} />}
                      </span>
                      <span className="flex-1">{o.label}</span>
                      <span className="text-xs text-ink-mute tabular">{o.count}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </Section>
      ))}
    </div>
  );
}

function Section({ title, count, defaultOpen, id, children }: { title: string; count: number; defaultOpen: boolean; id: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="py-4">
      <h3>
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={id} className="flex w-full items-center justify-between py-1 text-left text-[0.9375rem] font-medium">
          <span className="flex items-center gap-2">
            {title}
            {count > 0 && <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-optic px-1.5 text-[0.6875rem] font-semibold text-court-950">{count}</span>}
          </span>
          <ChevronDown className={cn("h-4 w-4 text-ink-mute transition-transform duration-300", open && "rotate-180")} />
        </button>
      </h3>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div id={id} initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }} className="overflow-hidden">
            <div className="pb-1 pt-3">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
