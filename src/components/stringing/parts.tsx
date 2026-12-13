import { cn } from "@/lib/cn";
import type { StringRatings } from "@/lib/stringing/shared";

/** Decorative racket head with a string bed (no product imagery). */
export function StringbedArt({ className, tension = "23 kg" }: { className?: string; tension?: string }) {
  const mains = Array.from({ length: 16 }, (_, i) => i);
  const crosses = Array.from({ length: 19 }, (_, i) => i);
  return (
    <svg viewBox="0 0 400 520" className={className} aria-hidden>
      <defs>
        <clipPath id="sb-head">
          <ellipse cx="200" cy="210" rx="128" ry="168" />
        </clipPath>
        <linearGradient id="sb-frame" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#c2d14b" />
          <stop offset="1" stopColor="#8fa62e" />
        </linearGradient>
      </defs>
      <g clipPath="url(#sb-head)" stroke="#f6f5ee" strokeOpacity="0.55" strokeWidth="1.6">
        {mains.map((i) => (
          <line key={`m${i}`} x1={200 - 120 + i * 16} y1="30" x2={200 - 120 + i * 16} y2="390" />
        ))}
        {crosses.map((i) => (
          <line key={`c${i}`} x1="60" y1={50 + i * 17.5} x2="340" y2={50 + i * 17.5} />
        ))}
      </g>
      <ellipse cx="200" cy="210" rx="134" ry="174" fill="none" stroke="url(#sb-frame)" strokeWidth="13" />
      <path d="M 160 378 Q 200 420 240 378 L 222 470 L 178 470 Z" fill="none" stroke="url(#sb-frame)" strokeWidth="11" strokeLinejoin="round" />
      <rect x="176" y="466" width="48" height="50" rx="9" fill="#c2d14b" />
      <g transform="translate(262 330)">
        <circle r="54" fill="#f6f5ee" />
        <circle r="46" fill="none" stroke="#1a3125" strokeOpacity="0.15" strokeWidth="6" />
        <path d="M -46 0 A 46 46 0 0 1 32.5 -32.5" fill="none" stroke="#bf4f2a" strokeWidth="6" strokeLinecap="round" />
        <text y="7" textAnchor="middle" fontSize="19" fontWeight="600" fill="#1a3125" fontFamily="inherit">
          {tension}
        </text>
      </g>
    </svg>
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
