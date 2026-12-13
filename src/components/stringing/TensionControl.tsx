"use client";
import { Minus, Plus } from "lucide-react";
import { kgToLbs, lbsToKg, TENSION_MAX, TENSION_MIN } from "@/lib/stringing/shared";
import { cn } from "@/lib/cn";

const show = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1));

/** Tension picker: value is always kg; it is shown and edited in the chosen unit. */
export function TensionControl({ id, label, kg, unit, onChange, invalid }: { id: string; label: string; kg: number; unit: "kg" | "lbs"; onChange: (kg: number) => void; invalid?: boolean }) {
  const lbs = unit === "lbs";
  const value = lbs ? kgToLbs(kg) : kg;
  const min = lbs ? Math.ceil(kgToLbs(TENSION_MIN)) : TENSION_MIN;
  const max = lbs ? Math.floor(kgToLbs(TENSION_MAX)) : TENSION_MAX;
  const step = lbs ? 1 : 0.5;
  const set = (v: number) => {
    if (!Number.isFinite(v)) return;
    const clamped = Math.min(max, Math.max(min, v));
    onChange(lbs ? lbsToKg(clamped) : Math.round(clamped * 10) / 10);
  };
  const btn = "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line-strong transition-colors hover:border-ink hover:bg-ink/[0.03] disabled:opacity-40";
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-medium">
        {label}
      </label>
      <div className="flex items-center gap-3">
        <button type="button" className={btn} onClick={() => set(Math.round((value - step) / step) * step)} disabled={value <= min} aria-label="−">
          <Minus className="h-4 w-4" />
        </button>
        <div className={cn("flex h-14 min-w-[8.5rem] items-baseline justify-center gap-1.5 rounded-[10px] border bg-paper px-4 pt-2.5", invalid ? "border-clay" : "border-line-strong")}>
          <input
            id={id}
            type="number"
            inputMode="decimal"
            min={min}
            max={max}
            step={step}
            value={show(value)}
            onChange={(e) => set(Number.parseFloat(e.target.value.replace(",", ".")))}
            className="w-[4.2ch] bg-transparent text-right text-[1.6rem] font-semibold tabular outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
          <span className="text-sm text-ink-mute">{unit}</span>
        </div>
        <button type="button" className={btn} onClick={() => set(Math.round((value + step) / step) * step)} disabled={value >= max} aria-label="+">
          <Plus className="h-4 w-4" />
        </button>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => set(Number(e.target.value))}
        aria-label={label}
        className="mt-4 w-full max-w-[20rem] accent-court-700"
      />
    </div>
  );
}
