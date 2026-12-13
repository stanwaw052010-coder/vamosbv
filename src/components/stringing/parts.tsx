import { cn } from "@/lib/cn";
import type { StringRatings } from "@/lib/stringing/shared";

/** The store's stringing machine, a Wilson Baiardo L (photo on a transparent background), on a light plate. */
export function MachinePhoto({ alt, className, eager }: { alt: string; className?: string; eager?: boolean }) {
  return (
    <div className={cn("relative isolate rounded-[20px] bg-[radial-gradient(120%_90%_at_50%_30%,var(--color-chalk)_0%,var(--color-sand)_75%)] p-[8%] shadow-[0_40px_90px_-35px_rgb(8_20_13/0.75)]", className)}>
      <span aria-hidden className="absolute inset-2.5 -z-10 rounded-[14px] border border-court-900/10" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/home/wilson-baiardo-l.webp" alt={alt} width={1000} height={1000} loading={eager ? "eager" : "lazy"} className="h-auto w-full" />
    </div>
  );
}

const KEYS: (keyof StringRatings)[] = ["power", "control", "spin", "comfort", "durability"];

/** Five small 1–5 bars (power, control, spin, comfort, durability). */
export function RatingBars({ ratings, labels, className, compact }: { ratings: StringRatings; labels: Record<keyof StringRatings, string>; className?: string; compact?: boolean }) {
  return (
    <dl className={cn("grid gap-1.5", compact ? "grid-cols-5 gap-x-2" : "", className)}>
      {KEYS.map((k) => (
        <div key={k} className={compact ? "" : "grid grid-cols-[6.5rem_1fr] items-center gap-3"}>
          <dt className={cn("text-ink-mute", compact ? "mb-1 truncate text-[0.6875rem]" : "text-xs")}>{labels[k]}</dt>
          <dd className="flex gap-0.5" aria-label={`${ratings[k]} / 5`}>
            {[1, 2, 3, 4, 5].map((n) => (
              <span key={n} className={cn("h-1.5 flex-1 rounded-full", n <= ratings[k] ? "bg-court-600" : "bg-sand")} />
            ))}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Numbered step heading used across the stringing pages. */
export function StepNumber({ n, active, done }: { n: number; active?: boolean; done?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[0.8125rem] font-semibold tabular transition-colors",
        done ? "bg-court-900 text-optic" : active ? "bg-optic text-court-950" : "bg-sand text-ink-mute",
      )}
    >
      {n}
    </span>
  );
}
