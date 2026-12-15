/**
 * New Year string of lights hanging under the header. The wire droops between hooks; one bulb
 * hangs from each loop and twinkles (no twinkle with reduced motion). Brand colours only.
 *
 * Built to cost nothing while it runs:
 * - only opacity is animated (the bulbs, and a soft glow drawn once behind them), which the browser
 *   runs on the compositor: no repaint per frame. Animating `filter: drop-shadow` here used to keep
 *   the main thread busy on every page;
 * - the bulbs are split into three groups that twinkle in turn (neighbouring bulbs never light up
 *   together), and each group fades as one layer. That is 6 animations instead of 44, and only 3
 *   cycle ends per period: React listens for animation events on the page root, so the browser
 *   wakes the main thread at the end of every cycle of every animation. With a different phase per
 *   bulb that meant a full-page style recalculation about 25 times a second.
 */
const COLORS = ["#c2d14b", "#bf4f2a", "#f6f5ee", "#4c8064", "#e8b84a"];
const LOOPS = 22;
const GROUPS = 3;
const PERIOD_S = 2.4;

export function Garland({ tone }: { tone: "light" | "dark" }) {
  const wire = Array.from({ length: LOOPS }, (_, i) => `M ${i} 0 Q ${i + 0.5} 1.3 ${i + 1} 0`).join(" ");
  const bulbs = Array.from({ length: LOOPS }, (_, i) => ({
    i,
    color: COLORS[(i * 3) % COLORS.length],
    left: `${((i + 0.5) / LOOPS) * 100}%`,
  }));
  const groups = Array.from({ length: GROUPS }, (_, g) => ({
    g,
    // Negative delay: each group starts part-way through its cycle, so the groups take turns.
    delay: `-${((g * PERIOD_S) / GROUPS).toFixed(2)}s`,
    bulbs: bulbs.filter((b) => b.i % GROUPS === g),
  }));
  return (
    <div className="pointer-events-none absolute inset-x-0 top-full h-4 overflow-visible" aria-hidden>
      <svg viewBox={`0 0 ${LOOPS} 1`} preserveAspectRatio="none" className="absolute inset-x-0 top-0 h-[9px] w-full overflow-visible">
        <path d={wire} fill="none" stroke={tone === "light" ? "rgb(246 245 238 / 0.35)" : "rgb(22 41 31 / 0.35)"} strokeWidth="1" vectorEffect="non-scaling-stroke" />
      </svg>
      {groups.map(({ g, delay, bulbs: own }) => (
        <div key={`glow-${g}`} className="garland-glows absolute inset-0" style={{ animationDelay: delay }}>
          {own.map((b) => (
            <span key={b.i} className="garland-glow" style={{ left: b.left, ["--bulb" as string]: b.color }} />
          ))}
        </div>
      ))}
      {groups.map(({ g, delay, bulbs: own }) => (
        <div key={`bulbs-${g}`} className="garland-bulbs absolute inset-0" style={{ animationDelay: delay }}>
          {own.map((b) => {
            const light = b.color === "#f6f5ee";
            return (
              <span key={b.i} className="absolute top-[3px] block -translate-x-1/2" style={{ left: b.left }}>
                <span className={tone === "dark" && light ? "mx-auto block h-[3px] w-[4px] rounded-[1px] bg-court-700" : "mx-auto block h-[3px] w-[4px] rounded-[1px] bg-court-600"} />
                <span
                  className="-mt-px block h-[8px] w-[6px] rounded-[50%_50%_50%_50%/40%_40%_60%_60%]"
                  style={{ background: b.color, boxShadow: tone === "dark" && light ? "inset 0 0 0 1px rgb(22 41 31 / 0.25)" : undefined }}
                />
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
}
