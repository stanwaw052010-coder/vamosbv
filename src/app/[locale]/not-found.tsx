import { headers } from "next/headers";
import { getI18n } from "@/lib/i18n/server";
import { defaultLocale, isLocale } from "@/lib/i18n/config";
import { ButtonLink } from "@/components/ui/Button";
import { LogoMark } from "@/components/brand/Logo";

export default async function NotFound() {
  // not-found.js receives no params — derive the locale from the request path.
  const h = await headers();
  const seg = (h.get("x-pathname") ?? "").split("/")[1];
  const { d, href } = getI18n(isLocale(seg) ? seg : defaultLocale);
  return (
    <section className="container-x flex min-h-[70vh] flex-col items-center justify-center py-24 text-center">
      <div className="relative mb-10">
        <span className="t-display block text-[clamp(7rem,22vw,16rem)] leading-none text-court-100">404</span>
        <LogoMark className="absolute left-1/2 top-1/2 h-20 w-auto -translate-x-1/2 -translate-y-1/2" />
      </div>
      <h1 className="t-heading text-[clamp(2rem,4vw,3rem)]">{d.errors.notFoundTitle}</h1>
      <p className="mt-4 max-w-md text-ink-soft">{d.errors.notFoundText}</p>
      <div className="mt-9 flex flex-wrap justify-center gap-3">
        <ButtonLink href={href("/")} arrow>{d.errors.home}</ButtonLink>
        <ButtonLink href={href("/shop")} variant="outline">{d.nav.allProducts}</ButtonLink>
      </div>
    </section>
  );
}
