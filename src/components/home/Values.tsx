import { Gem, ShieldCheck, Zap, MessagesSquare } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import type { Dictionary } from "@/lib/i18n/dictionaries";

const ICONS = [Gem, ShieldCheck, Zap, MessagesSquare];

/** Ticker + the four advantages named in the brief: exclusive, quality, speed, service. */
export function Values({ d }: { d: Dictionary }) {
  const words = d.home.values.map((v) => v.title);
  const row = [...words, ...words];
  return (
    <section aria-label={d.home.values.map((v) => v.title).join(", ")}>
      <div className="overflow-hidden border-b border-line bg-optic py-4 text-court-950" aria-hidden>
        <div className="flex w-max animate-marquee gap-10 motion-reduce:animate-none">
          {[0, 1].map((k) => (
            <div key={k} className="flex shrink-0 items-center gap-10">
              {row.map((w, i) => (
                <span key={`${k}-${i}`} className="flex items-center gap-10 text-[clamp(1.1rem,2vw,1.6rem)] font-medium tracking-[-0.02em]">
                  {w}
                  <svg viewBox="0 0 20 20" className="h-4 w-4 text-court-900"><circle cx="10" cy="10" r="9" fill="currentColor" /><path d="M 13 2.5 C 9 5 9 15 13 17.5" stroke="#c2d14b" strokeWidth="1.6" fill="none" /></svg>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="container-x grid gap-px overflow-hidden py-10 sm:grid-cols-2 sm:py-16 sm:py-20 lg:grid-cols-4 lg:py-24">
        {d.home.values.map((v, i) => {
          const Icon = ICONS[i];
          return (
            <Reveal key={v.title} delay={i * 0.08} className="group relative px-1 py-5 sm:px-6 sm:py-6 lg:border-l lg:border-line lg:first:border-l-0 lg:first:pl-0">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[0.6875rem] tracking-[0.14em] text-court-600">0{i + 1}</span>
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line-strong transition-colors duration-500 group-hover:border-court-900 group-hover:bg-court-900 group-hover:text-optic">
                  <Icon className="h-[18px] w-[18px]" strokeWidth={1.5} />
                </span>
              </div>
              <h3 className="mt-4 text-xl sm:mt-8 font-medium tracking-[-0.02em]">{v.title}</h3>
              <p className="mt-2.5 max-w-[19rem] text-[0.9375rem] leading-relaxed text-ink-soft">{v.text}</p>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}
