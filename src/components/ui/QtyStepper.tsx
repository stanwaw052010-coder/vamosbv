"use client";
import { Minus, Plus } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { cn } from "@/lib/cn";

export function QtyStepper({ value, max, onChange, size = "md", className }: { value: number; max: number; onChange: (n: number) => void; size?: "sm" | "md"; className?: string }) {
  const { d } = useI18n();
  const h = size === "sm" ? "h-8" : "h-11";
  const w = size === "sm" ? "w-8" : "w-11";
  return (
    <div className={cn("inline-flex items-center rounded-full border border-line-strong bg-paper", h, className)} role="group" aria-label={d.product.quantity}>
      <button type="button" onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label={d.product.decrease} className={cn("inline-flex items-center justify-center rounded-full transition-colors hover:bg-sand disabled:opacity-35", h, w)}>
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span className={cn("min-w-6 text-center text-sm tabular", size === "md" && "min-w-8")} aria-live="polite">
        {value}
      </span>
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= Math.min(max, 99)} aria-label={d.product.increase} className={cn("inline-flex items-center justify-center rounded-full transition-colors hover:bg-sand disabled:opacity-35", h, w)}>
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
