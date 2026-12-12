import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { attributes } from "@/lib/catalog/attributes";
import { tr, type Locale } from "@/lib/i18n/config";
import { lp } from "@/lib/i18n/paths";
import { plural } from "@/lib/i18n/format";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";

const LEVELS = ["beginner", "intermediate", "advanced", "pro"] as const;

export function Levels({ d, locale, counts }: { d: Dictionary; locale: Locale; counts: Record<string, number> }) {
  const def = attributes.level;
  return (
    <section className="container-x py-16 sm:py-24">
      <SectionHeading index="04" eyebrow={d.home.levelsEyebrow} title={d.home.levelsTitle} />
      <ol className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {LEVELS.map((lvl, i) => (
          <Reveal as="li" key={lvl} delay={i * 0.07}>
            <Link
              href={lp(locale, `/shop/rackets?level=${lvl}`)}
              className="group relative flex h-full min-h-[17rem] flex-col overflow-hidden rounded-[8px] border border-line bg-paper p-6 transition-colors duration-500 hover:border-court-900 hover:bg-court-900 hover:text-chalk"
            >
              {/* Intensity meter: four bars, filled to the level */}
              <span className="flex items-end gap-1" aria-hidden>
                {LEVELS.map((_, b) => (
                  <span
                    key={b}
                    className={`w-2 rounded-[1px] transition-colors duration-500 ${b <= i ? "bg-court-600 group-hover:bg-optic" : "bg-line-strong group-hover:bg-chalk/20"}`}
                    style={{ height: `${10 + b * 6}px` }}
                  />
                ))}
              </span>
              <span className="mt-auto">
                <span className="t-label block text-ink-mute transition-colors group-hover:text-chalk/55">{plural(locale, counts[lvl] ?? 0, d.catalog.results, { n: counts[lvl] ?? 0 })}</span>
                <span className="mt-2 block text-2xl font-medium tracking-[-0.02em]">{tr(def.values![lvl], locale)}</span>
                <span className="mt-2 block text-sm leading-relaxed text-ink-soft transition-colors group-hover:text-chalk/70">{d.home.levels[lvl]}</span>
              </span>
              <span className="mt-6 inline-flex h-10 w-10 items-center justify-center rounded-full border border-line-strong transition-all duration-500 group-hover:border-optic group-hover:bg-optic group-hover:text-court-950">
                <ArrowRight className="h-4 w-4 transition-transform duration-500 group-hover:-rotate-45" />
              </span>
            </Link>
          </Reveal>
        ))}
      </ol>
    </section>
  );
}
