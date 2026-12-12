import { attrLabel, formatAttrValue, specOrder } from "@/lib/catalog/attributes";
import type { SpecValue } from "@/lib/db/schema";
import type { Locale } from "@/lib/i18n/config";

const HIDDEN = new Set(["colorFamily", "productType"]);

export function orderedSpecs(specs: Record<string, SpecValue>) {
  const keys = Object.keys(specs).filter((k) => !HIDDEN.has(k) && specs[k] !== "" && specs[k] != null);
  return keys.sort((a, b) => {
    const ia = specOrder.indexOf(a);
    const ib = specOrder.indexOf(b);
    return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib);
  });
}

export function SpecTable({ specs, locale, extra = [] }: { specs: Record<string, SpecValue>; locale: Locale; extra?: { label: string; value: string }[] }) {
  const rows = [...orderedSpecs(specs).map((k) => ({ label: attrLabel(k, locale), value: formatAttrValue(k, specs[k], locale) })), ...extra];
  return (
    <dl className="divide-y divide-line border-y border-line">
      {rows.map((r) => (
        <div key={r.label} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] gap-4 py-3.5 text-[0.9375rem]">
          <dt className="text-ink-mute">{r.label}</dt>
          <dd className="font-medium tabular">{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Racket "key numbers" visual: four calibrated scales. */
export function RacketScales({ specs, locale, title }: { specs: Record<string, SpecValue>; locale: Locale; title: string }) {
  const scales: [string, number, number][] = [
    ["headSize", 85, 120],
    ["weight", 240, 340],
    ["balance", 300, 365],
    ["stiffness", 55, 75],
  ];
  const rows = scales
    .map(([k, min, max]) => ({ k, n: Number(specs[k]), min, max }))
    .filter((r) => Number.isFinite(r.n));
  if (rows.length < 2) return null;
  return (
    <div className="rounded-[10px] bg-court-900 p-6 text-chalk sm:p-8">
      <p className="t-eyebrow text-optic">{title}</p>
      <ul className="mt-6 grid gap-6 sm:grid-cols-2">
        {rows.map((r) => {
          const pct = Math.max(4, Math.min(100, ((r.n - r.min) / (r.max - r.min)) * 100));
          return (
            <li key={r.k}>
              <div className="flex items-baseline justify-between">
                <span className="t-label text-chalk/55">{attrLabel(r.k, locale)}</span>
                <span className="font-mono text-xl tabular">{formatAttrValue(r.k, r.n, locale)}</span>
              </div>
              <div className="relative mt-3 h-6">
                <div className="absolute inset-x-0 top-1/2 h-px bg-chalk/15" />
                {[0, 25, 50, 75, 100].map((t) => (
                  <span key={t} className="absolute top-1/2 h-2 w-px -translate-y-1/2 bg-chalk/25" style={{ left: `${t}%` }} />
                ))}
                <span className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-optic shadow-[0_0_0_5px_rgb(194_209_75/0.18)]" style={{ left: `${pct}%` }} />
              </div>
              <div className="mt-1 flex justify-between font-mono text-[0.625rem] text-chalk/40 tabular">
                <span>{r.min}</span>
                <span>{r.max}</span>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
