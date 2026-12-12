"use client";
import * as Dialog from "@radix-ui/react-dialog";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { SlidersHorizontal, X } from "lucide-react";
import type { Facet, SortKey } from "@/lib/catalog/types";
import { useI18n } from "@/lib/i18n/client";
import { useCatalogNav } from "./CatalogNav";
import { FilterPanel } from "./FilterPanel";
import { Button } from "@/components/ui/Button";

const SORTS: SortKey[] = ["featured", "newest", "price-asc", "price-desc", "rating", "name"];

type Chip = { key: string; value: string | null; label: string };

function chipsFrom(facets: Facet[]): Chip[] {
  const out: Chip[] = [];
  for (const f of facets) {
    if (f.type === "enum") for (const v of f.selected) out.push({ key: f.key, value: v, label: f.options.find((o) => o.value === v)?.label ?? v });
    else if (f.type === "range" && f.selected) out.push({ key: f.key, value: null, label: `${f.label}: ${f.unit === "€" ? `€${f.selected[0]}–€${f.selected[1]}` : `${f.selected[0]}–${f.selected[1]}${f.unit ? ` ${f.unit}` : ""}`}` });
    else if (f.type === "toggle" && f.selected) out.push({ key: f.key, value: null, label: f.label });
  }
  return out;
}

export function CatalogToolbar({ facets, total, sort }: { facets: Facet[]; total: number; sort: SortKey }) {
  const { d, plural, fmt } = useI18n();
  const { update, clear, params } = useCatalogNav();
  const [open, setOpen] = useState(false);
  const chips = chipsFrom(facets);

  const removeChip = (c: Chip) => {
    if (c.value == null) return update({ [c.key]: null });
    const rest = (params.get(c.key) ?? "").split(",").filter((v) => v && v !== c.value);
    update({ [c.key]: rest.join(",") || null });
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-3 border-y border-line py-3">
        <div className="flex items-center gap-3">
          <Dialog.Root open={open} onOpenChange={setOpen}>
            <Dialog.Trigger asChild>
              <button type="button" className="inline-flex h-10 items-center gap-2 rounded-full border border-line-strong px-4 text-sm font-medium transition-colors hover:border-ink lg:hidden">
                <SlidersHorizontal className="h-4 w-4" strokeWidth={1.6} />
                {d.catalog.filters}
                {chips.length > 0 && <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-optic px-1.5 text-[0.6875rem] font-semibold text-court-950">{chips.length}</span>}
              </button>
            </Dialog.Trigger>
            <AnimatePresence>
              {open && (
                <Dialog.Portal forceMount>
                  <Dialog.Overlay asChild forceMount>
                    <motion.div className="fixed inset-0 z-[60] bg-court-950/45" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
                  </Dialog.Overlay>
                  <Dialog.Content asChild forceMount aria-describedby={undefined}>
                    <motion.div
                      className="fixed inset-x-0 bottom-0 z-[61] flex max-h-[88dvh] flex-col rounded-t-[16px] bg-chalk focus:outline-none"
                      initial={{ y: "100%" }}
                      animate={{ y: 0 }}
                      exit={{ y: "100%" }}
                      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                    >
                      <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-line-strong" aria-hidden />
                      <div className="flex items-center justify-between px-5 pb-2 pt-3">
                        <Dialog.Title className="text-lg font-medium">{d.catalog.filters}</Dialog.Title>
                        <Dialog.Close className="-mr-2 inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-sand" aria-label={d.common.close}>
                          <X className="h-5 w-5" />
                        </Dialog.Close>
                      </div>
                      <div className="flex-1 overflow-y-auto overscroll-contain px-5">
                        <FilterPanel facets={facets} idPrefix="m" />
                      </div>
                      <div className="grid grid-cols-[auto_1fr] gap-2 border-t border-line p-4">
                        <Button variant="ghost" onClick={clear} disabled={!chips.length}>
                          {d.catalog.clearAll}
                        </Button>
                        <Button onClick={() => setOpen(false)}>{fmt(d.catalog.showResults, { n: total })}</Button>
                      </div>
                    </motion.div>
                  </Dialog.Content>
                </Dialog.Portal>
              )}
            </AnimatePresence>
          </Dialog.Root>
          <p className="text-sm text-ink-soft tabular" aria-live="polite">
            {plural(total, d.catalog.results, { n: total })}
          </p>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <span className="hidden text-ink-mute sm:inline">{d.catalog.sortBy}</span>
          <select value={sort} onChange={(e) => update({ sort: e.target.value === "featured" ? null : e.target.value })} className="field h-10 w-auto min-w-0 rounded-full py-0 pl-4 pr-9 text-sm" aria-label={d.catalog.sortBy}>
            {SORTS.map((s) => (
              <option key={s} value={s}>
                {d.catalog.sort[s]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <AnimatePresence initial={false}>
        {chips.length > 0 && (
          <motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="flex flex-wrap items-center gap-2 overflow-hidden pt-4" aria-label={d.catalog.activeFilters}>
            {chips.map((c) => (
              <li key={`${c.key}:${c.value}`}>
                <button type="button" onClick={() => removeChip(c)} aria-label={fmt(d.catalog.removeFilter, { name: c.label })} className="inline-flex items-center gap-1.5 rounded-full bg-court-100 py-1.5 pl-3 pr-2 text-[0.8125rem] text-court-900 transition-colors hover:bg-court-200">
                  {c.label}
                  <X className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
            <li>
              <button type="button" onClick={clear} className="px-2 text-[0.8125rem] font-medium underline-offset-4 hover:underline">
                {d.catalog.clearAll}
              </button>
            </li>
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
