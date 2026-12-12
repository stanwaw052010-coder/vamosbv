import type { InstagramPost } from "@/lib/integrations/instagram";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { InstagramIcon } from "@/components/brand/SocialIcons";
import { Reveal } from "@/components/ui/Reveal";

/**
 * Live Instagram grid when the Graph API token is configured; otherwise a clearly labelled
 * placeholder built from catalogue imagery (never fake "posts").
 */
export function Instagram({ d, handle, posts, placeholders }: { d: Dictionary; handle: string; posts: InstagramPost[] | null; placeholders: string[] }) {
  const clean = handle.replace(/^@/, "");
  const live = !!posts?.length;
  return (
    <section className="container-x py-16 sm:py-24">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="t-eyebrow flex items-center gap-2.5 text-ink-soft">
            <InstagramIcon className="h-4 w-4" />
            Instagram
          </p>
          <h2 className="t-heading mt-4 text-[clamp(2rem,4.4vw,3.6rem)]">{d.home.instagramTitle}</h2>
        </div>
        {clean && (
          <a href={`https://instagram.com/${clean}`} target="_blank" rel="noopener noreferrer" className="link-underline font-mono text-sm">
            @{clean}
          </a>
        )}
      </div>
      <ul className="mt-10 grid grid-cols-3 gap-2 sm:gap-3 lg:grid-cols-6">
        {live
          ? posts!.map((p, i) => (
              <Reveal as="li" key={p.id} delay={i * 0.05}>
                <a href={p.permalink} target="_blank" rel="noopener noreferrer" className="group relative block aspect-square overflow-hidden rounded-[6px] bg-sand">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.image} alt={p.caption || "Instagram"} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                  <span className="absolute inset-0 flex items-center justify-center bg-court-950/0 opacity-0 transition-all duration-500 group-hover:bg-court-950/40 group-hover:opacity-100">
                    <InstagramIcon className="h-6 w-6 text-chalk" />
                  </span>
                </a>
              </Reveal>
            ))
          : placeholders.slice(0, 6).map((src, i) => (
              <Reveal as="li" key={src} delay={i * 0.05}>
                <div className="relative aspect-square overflow-hidden rounded-[6px] bg-sand">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" loading="lazy" className="h-full w-full object-cover opacity-80 grayscale-[35%]" />
                  <span className="absolute inset-0 bg-[repeating-linear-gradient(135deg,transparent_0_12px,rgb(246_245_238/0.12)_12px_13px)]" />
                </div>
              </Reveal>
            ))}
      </ul>
      {!live && (
        <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-dashed border-line-strong px-4 py-2 text-[0.8125rem] text-ink-mute">
          <span className="rounded-full bg-sand px-2 py-0.5 font-mono text-[0.625rem] uppercase tracking-wider">{d.common.demo}</span>
          {d.home.instagramDemo}
        </p>
      )}
    </section>
  );
}
