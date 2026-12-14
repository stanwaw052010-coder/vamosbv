import { cn } from "@/lib/cn";

/** Vector redraw of the client's VAMOS logo (V-mark with ball + extended wordmark). */
export function LogoMark({ className, ink = "currentColor", ball = "#c2d14b", gap = "var(--logo-gap, #f6f5ee)" }: { className?: string; ink?: string; ball?: string; gap?: string }) {
  return (
    <svg viewBox="680 226 415 222" className={className} aria-hidden="true">
      <defs>
        <clipPath id="vamos-ball-clip">
          <path d="M 752 226 L 1018 226 L 896 380 Q 892 385 886 385 Q 880 385 876 380 Z" />
        </clipPath>
      </defs>
      <path fill={ink} d="M 690 263 L 763 263 L 886 418 L 1010 263 L 1085 263 L 945 437 L 829 437 Z" />
      <g clipPath="url(#vamos-ball-clip)">
        <circle cx="890" cy="310" r="72" fill={ball} />
        <path d="M 922 244 C 898 256 892 280 892 302 C 892 332 878 352 850 360" fill="none" stroke={gap} strokeWidth="10" strokeLinecap="round" />
      </g>
    </svg>
  );
}

export function Wordmark({ className, ink = "currentColor" }: { className?: string; ink?: string }) {
  return (
    <svg viewBox="474 488 824 109" className={className} aria-hidden="true">
      <g fill={ink}>
        <path d="M 479 493 L 516 493 L 565 570 L 612 493 L 648 493 L 585 592 L 543 592 Z" />
        <path fillRule="evenodd" d="M 622 592 L 680 493 L 722 493 L 785 592 L 750 592 L 740 575 L 666 575 L 656 592 Z M 680 555 L 726 555 L 703 517 Z" />
        <path d="M 800 592 L 800 506 Q 800 493 813 493 L 834 493 L 887 562 L 940 493 L 962 493 Q 975 493 975 506 L 975 592 L 944 592 L 944 532 L 899 592 L 875 592 L 831 532 L 831 592 Z" />
        <path fillRule="evenodd" d="M 1036 493 L 1092 493 Q 1137 493 1137 538 L 1137 547 Q 1137 592 1092 592 L 1036 592 Q 991 592 991 547 L 991 538 Q 991 493 1036 493 Z M 1037 516 Q 1023 516 1023 530 L 1023 555 Q 1023 569 1037 569 L 1091 569 Q 1105 569 1105 555 L 1105 530 Q 1105 516 1091 516 Z" />
        <path d="M 1190 493 L 1272 493 L 1277 517 L 1192 517 Q 1182 517 1182 525 Q 1182 532 1192 532 L 1252 532 Q 1293 532 1293 562 Q 1293 592 1256 592 L 1150 592 L 1158 569 L 1250 569 Q 1260 569 1260 561 Q 1260 553 1250 553 L 1190 553 Q 1150 553 1150 523 Q 1150 493 1190 493 Z" />
      </g>
    </svg>
  );
}

/**
 * New Year: a Santa hat on the ball. Drawn in the mark's own coordinates on a box 70 units taller,
 * laid over the mark so the logo keeps its size and place.
 */
function SantaHat({ ink }: { ink: string }) {
  return (
    <svg viewBox="680 156 415 292" className="pointer-events-none absolute inset-x-0 bottom-0 h-[131.5%] w-full overflow-visible" aria-hidden="true">
      <g transform="translate(893 246) rotate(-14) scale(0.74) translate(-895 -256)">
        <path d="M 838 256 C 846 200 884 160 936 158 C 972 157 996 176 1004 204 C 990 196 972 194 958 202 C 948 218 948 238 952 254 Z" fill="#bf4f2a" />
        <path d="M 936 158 C 972 157 996 176 1004 204 C 990 196 972 194 958 202 C 950 186 944 172 936 158 Z" fill="#a2401f" />
        <rect x="828" y="242" width="134" height="28" rx="14" fill="#f6f5ee" stroke={ink} strokeWidth="5" />
        <circle cx="1006" cy="210" r="17" fill="#f6f5ee" stroke={ink} strokeWidth="5" />
      </g>
    </svg>
  );
}

/** Horizontal lock-up used in the header: mark + wordmark. */
export function Logo({ className, tone = "dark", hat = false }: { className?: string; tone?: "dark" | "light"; hat?: boolean }) {
  const ink = tone === "dark" ? "#16291f" : "#f6f5ee";
  const gap = tone === "dark" ? "#f6f5ee" : "#1a3125";
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span className="relative inline-flex">
        <LogoMark className="h-[1.35em] w-auto" ink={ink} gap={gap} />
        {hat && <SantaHat ink={ink} />}
      </span>
      <Wordmark className="h-[0.78em] w-auto" ink={ink} />
      <span className="sr-only">Vamos</span>
    </span>
  );
}
