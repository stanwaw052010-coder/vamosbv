"use client";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { Check, X, AlertCircle } from "lucide-react";
import { useUI } from "@/lib/store/client";
import { useI18n } from "@/lib/i18n/client";

export function Toaster() {
  const toasts = useUI((s) => s.toasts);
  const dismiss = useUI((s) => s.dismiss);
  const { d } = useI18n();
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-[70] flex flex-col items-center gap-2 px-4 sm:bottom-6 sm:items-end sm:px-6">
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96, transition: { duration: 0.2 } }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            className="pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-[8px] bg-court-900 p-2.5 pr-3 text-chalk shadow-[0_20px_50px_-20px_rgb(18_36_26/0.7)]"
            role="status"
          >
            {t.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={t.image} alt="" className="h-12 w-10 shrink-0 rounded-[4px] bg-chalk object-cover" />
            ) : (
              <span className={`ml-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${t.tone === "error" ? "bg-clay" : "bg-optic text-court-950"}`}>
                {t.tone === "error" ? <AlertCircle className="h-4 w-4" /> : <Check className="h-4 w-4" />}
              </span>
            )}
            <p className="flex-1 text-sm">{t.message}</p>
            {t.action &&
              (t.action.href ? (
                <Link href={t.action.href} onClick={() => dismiss(t.id)} className="rounded-full bg-optic px-3.5 py-1.5 text-xs font-semibold text-court-950">
                  {t.action.label}
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    t.action?.onClick?.();
                    dismiss(t.id);
                  }}
                  className="rounded-full bg-optic px-3.5 py-1.5 text-xs font-semibold text-court-950"
                >
                  {t.action.label}
                </button>
              ))}
            <button type="button" onClick={() => dismiss(t.id)} aria-label={d.common.close} className="inline-flex h-7 w-7 items-center justify-center rounded-full text-chalk/60 hover:bg-chalk/10 hover:text-chalk">
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
