"use client";
import { motion } from "motion/react";
import { Truck } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";

export function FreeShippingMeter({ subtotal, threshold }: { subtotal: number; threshold: number | null }) {
  const { d, fmt, money } = useI18n();
  if (threshold == null) return null;
  const remaining = Math.max(0, threshold - subtotal);
  const pct = Math.min(100, (subtotal / threshold) * 100);
  return (
    <div className="rounded-[6px] bg-court-100/70 px-4 py-3">
      <p className="flex items-center gap-2 text-[0.8125rem]">
        <Truck className="h-4 w-4 text-court-600" strokeWidth={1.6} />
        {remaining > 0 ? fmt(d.cart.freeProgress, { amount: money(remaining) }) : <span className="font-medium text-court-700">{d.cart.freeUnlocked}</span>}
      </p>
      <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-court-200">
        <motion.div className="h-full rounded-full bg-court-600" initial={false} animate={{ width: `${pct}%` }} transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }} />
      </div>
    </div>
  );
}
