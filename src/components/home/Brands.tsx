import Link from "next/link";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import { lp } from "@/lib/i18n/paths";

export function Brands({ d, locale, brands }: { d: Dictionary; locale: Locale; brands: { slug: string; name: string }[] }) {
  if (!brands.length) return null;
  const row = [...brands, ...brands];
  return (
    <section className="border-y border-line py-12 sm:py-16" aria-labelledby="brands-title">
      <div className="container-x mb-8 flex items-center justify-between">
        <h2 id="brands-title" className="t-eyebrow text-ink-soft">{d.home.brandsTitle}</h2>
        <span className="t-label text-ink-mute">{brands.length}</span>
      </div>
      <div className="group relative overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
        <ul className="flex w-max animate-marquee gap-16 group-hover:[animation-play-state:paused] motion-reduce:animate-none sm:gap-24">
          {row.map((b, i) => (
            <li key={`${b.slug}-${i}`} aria-hidden={i >= brands.length || undefined}>
              <Link
                href={lp(locale, `/shop?brand=${b.slug}`)}
                tabIndex={i >= brands.length ? -1 : undefined}
                className="block whitespace-nowrap text-[clamp(2rem,4.5vw,3.75rem)] font-semibold uppercase tracking-[0.06em] text-ink/20 transition-colors duration-500 hover:text-court-900"
                style={{ fontStretch: "125%" }}
              >
                {b.name}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
