/**
 * New Year string of lights hanging under the header. The wire droops between hooks; one bulb
 * hangs from each loop and twinkles (no twinkle with reduced motion). Brand colours only.
 */
const COLORS = ["#c2d14b", "#bf4f2a", "#f6f5ee", "#4c8064", "#e8b84a"];
const LOOPS = 22;

export function Garland({ tone }: { tone: "light" | "dark" }) {
  const wire = Array.from({ length: LOOPS }, (_, i) => `M ${i} 0 Q ${i + 0.5} 1.3 ${i + 1} 0`).join(" ");
  return (
    <div className="pointer-events-none absolute inset-x-0 top-full h-4 overflow-visible" aria-hidden>
      <svg viewBox={`0 0 ${LOOPS} 1`} preserveAspectRatio="none" className="absolute inset-x-0 top-0 h-[9px] w-full overflow-visible">
        <path d={wire} fill="none" stroke={tone === "light" ? "rgb(246 245 238 / 0.35)" : "rgb(22 41 31 / 0.35)"} strokeWidth="1" vectorEffect="non-scaling-stroke" />
      </svg>
      {Array.from({ length: LOOPS }, (_, i) => {
        const color = COLORS[(i * 3) % COLORS.length];
        const light = color === "#f6f5ee";
        return (
          <span
            key={i}
            className="garland-bulb absolute top-[3px] -translate-x-1/2"
            style={{ left: `${((i + 0.5) / LOOPS) * 100}%`, animationDelay: `${(i * 0.37) % 2.4}s`, ["--bulb" as string]: color }}
          >
            <span className={tone === "dark" && light ? "block h-[3px] w-[4px] rounded-[1px] bg-court-700" : "block h-[3px] w-[4px] rounded-[1px] bg-court-600"} />
            <span className="-mt-px block h-[8px] w-[6px] rounded-[50%_50%_50%_50%/40%_40%_60%_60%]" style={{ background: color, boxShadow: tone === "dark" && light ? "inset 0 0 0 1px rgb(22 41 31 / 0.25)" : undefined }} />
          </span>
        );
      })}
    </div>
  );
}
