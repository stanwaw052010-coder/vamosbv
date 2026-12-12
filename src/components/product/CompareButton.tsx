"use client";
import { ArrowLeftRight, Check } from "lucide-react";
import { useCompare, useUI, useHydrated } from "@/lib/store/client";
import { useI18n } from "@/lib/i18n/client";
import { cn } from "@/lib/cn";

export function CompareButton({ productId, className, compact = false }: { productId: number; className?: string; compact?: boolean }) {
  const hydrated = useHydrated();
  const active = useCompare((s) => s.ids.includes(productId)) && hydrated;
  const toggle = useCompare((s) => s.toggle);
  const toast = useUI((s) => s.toast);
  const { d, href } = useI18n();
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const ok = toggle(productId);
        if (!ok) toast({ message: d.compare.max, tone: "error" });
        else if (!active) toast({ message: d.compare.added, action: { label: d.compare.open, href: href("/compare") } });
      }}
      className={cn("inline-flex items-center gap-2 text-sm transition-colors", className)}
    >
      {active ? <Check className="h-4 w-4 text-court-600" strokeWidth={2} /> : <ArrowLeftRight className="h-4 w-4" strokeWidth={1.6} />}
      {!compact && <span>{active ? d.product.inCompare : d.product.addToCompare}</span>}
      {compact && <span className="sr-only">{active ? d.product.removeFromCompare : d.product.addToCompare}</span>}
    </button>
  );
}
