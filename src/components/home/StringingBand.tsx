import Link from "next/link";
import { ArrowUpRight, Compass } from "lucide-react";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import { lp } from "@/lib/i18n/paths";
import { Reveal } from "@/components/ui/Reveal";
import { ButtonLink } from "@/components/ui/Button";
import { QuickBookTrigger } from "@/components/stringing/QuickBooking";
import { MachinePhoto } from "@/components/stringing/parts";

/** Home page: the stringing service and the racket finder. */
export function StringingBand({ d, locale, enabled }: { d: Dictionary; locale: Locale; enabled: boolean }) {
  const h = d.home;
  return (
    <section className="container-x py-10 sm:py-16" aria-labelledby="stringing-title">
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="relative isolate overflow-hidden rounded-[14px] bg-court-900 text-chalk lg:col-span-8">
          <div className="grain absolute inset-0 -z-10 opacity-60" aria-hidden />
          <div className="grid items-center gap-6 p-7 sm:grid-cols-[1fr_auto] sm:p-12">
            <Reveal>
              <p className="t-eyebrow text-optic">{h.stringingEyebrow}</p>
              <h2 id="stringing-title" className="t-display mt-4 text-[clamp(2.2rem,5vw,4.2rem)] leading-[0.95]">
                {h.stringingTitle}
                <br />
                <span className="text-optic">{h.stringingAccent}</span>
              </h2>
              <p className="mt-5 max-w-md text-chalk/80">{h.stringingText}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                {enabled && (
                  <QuickBookTrigger size="md">{h.stringingCta}</QuickBookTrigger>
                )}
                <ButtonLink href={lp(locale, "/stringing/string-finder")} variant="outline-light">
                  {h.stringingFinder}
                </ButtonLink>
              </div>
              {enabled && (
                <p className="mt-5 text-sm text-chalk/65">
                  <Link href={lp(locale, "/stringing/book")} className="link-underline inline-flex items-center gap-1 font-medium text-optic">
                    {d.stringing.fullBook} <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>{" "}
                  — {d.quick.fullHint}
                </p>
              )}
            </Reveal>
            <figure className="mx-auto w-56 sm:w-60 lg:w-72">
              <MachinePhoto alt={h.stringingMachine} />
              <figcaption className="t-label mt-4 text-center text-chalk/60">{h.stringingMachine}</figcaption>
            </figure>
          </div>
        </div>
        <Link href={lp(locale, "/racket-finder")} className="group relative flex flex-col justify-between overflow-hidden rounded-[14px] bg-optic p-7 text-court-950 sm:p-10 lg:col-span-4">
          <Compass className="h-10 w-10 transition-transform duration-700 group-hover:rotate-45" strokeWidth={1.3} />
          <div className="mt-10">
            <h3 className="t-heading text-[clamp(1.8rem,3vw,2.4rem)] leading-[1]">{h.racketFinderTitle}</h3>
            <p className="mt-3 text-court-900/80">{h.racketFinderText}</p>
            <span className="mt-6 inline-flex items-center gap-1.5 font-medium">
              {h.racketFinderCta} <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </span>
          </div>
        </Link>
      </div>
    </section>
  );
}
