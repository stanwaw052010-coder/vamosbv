import Image from "next/image";
import { Check } from "lucide-react";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";

/** Split layout for sign-in, registration and password reset. */
export function AuthShell({ d, title, text, children }: { d: Dictionary; title: string; text?: string; children: React.ReactNode }) {
  return (
    <div className="container-x grid gap-10 pb-24 pt-8 lg:grid-cols-12 lg:gap-16 lg:pt-12">
      <aside className="relative hidden overflow-hidden rounded-[14px] bg-court-900 text-chalk lg:col-span-6 lg:block">
        <Image
          src="/home/spotlight-pure-drive.webp"
          alt=""
          fill
          sizes="(min-width: 1024px) 50vw, 1px"
          quality={90}
          className="object-cover object-[50%_30%]"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-t from-court-950/90 via-court-950/30 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-10">
          <p className="t-eyebrow text-optic">Vamos</p>
          <ul className="mt-5 space-y-3">
            {d.account.perks.map((p) => (
              <li key={p} className="flex items-start gap-3 text-[1.0625rem] leading-snug">
                <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-optic text-court-900">
                  <Check className="h-3 w-3" strokeWidth={3} />
                </span>
                {p}
              </li>
            ))}
          </ul>
        </div>
      </aside>
      <div className="flex flex-col justify-center lg:col-span-5 lg:col-start-8 lg:min-h-[38rem]">
        <h1 className="t-display text-[clamp(2.4rem,5vw,3.75rem)]">{title}</h1>
        {text && <p className="mt-4 max-w-md text-ink-soft">{text}</p>}
        <div className="mt-10 max-w-md">{children}</div>
      </div>
    </div>
  );
}
