"use client";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

/** Dual-thumb range built from two native range inputs (keyboard + screen-reader friendly). */
export function RangeFacet({ min, max, value, unit, step = 1, onCommit, labels }: { min: number; max: number; value: [number, number] | null; unit?: string; step?: number; onCommit: (v: [number, number] | null) => void; labels: { min: string; max: string } }) {
  const [lo, setLo] = useState(value?.[0] ?? min);
  const [hi, setHi] = useState(value?.[1] ?? max);
  useEffect(() => {
    setLo(value?.[0] ?? min);
    setHi(value?.[1] ?? max);
  }, [value, min, max]);
  const commit = () => onCommit(lo <= min && hi >= max ? null : [lo, hi]);
  const pct = (v: number) => ((v - min) / (max - min)) * 100;
  const show = (v: number) => (unit === "€" ? `€${v}` : `${v}${unit ? ` ${unit}` : ""}`);
  const thumb =
    "pointer-events-none absolute inset-0 h-full w-full appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:cursor-grab [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-court-900 [&::-webkit-slider-thumb]:bg-paper [&::-webkit-slider-thumb]:shadow [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-court-900 [&::-moz-range-thumb]:bg-paper";
  return (
    <div className="px-1 pt-1">
      <div className="relative h-5">
        <div className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-line-strong" />
        <div className="absolute top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-court-700" style={{ left: `${pct(lo)}%`, right: `${100 - pct(hi)}%` }} />
        <input type="range" aria-label={labels.min} min={min} max={max} step={step} value={lo} onChange={(e) => setLo(Math.min(Number(e.target.value), hi - step))} onPointerUp={commit} onKeyUp={commit} className={cn(thumb, lo > max - (max - min) / 10 && "z-10")} />
        <input type="range" aria-label={labels.max} min={min} max={max} step={step} value={hi} onChange={(e) => setHi(Math.max(Number(e.target.value), lo + step))} onPointerUp={commit} onKeyUp={commit} className={thumb} />
      </div>
      <div className="mt-3 flex justify-between font-mono text-xs text-ink-soft tabular">
        <span>{show(lo)}</span>
        <span>{show(hi)}</span>
      </div>
    </div>
  );
}
