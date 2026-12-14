import type { Metadata } from "next";
import { resolveLocale, getI18n } from "@/lib/i18n/server";
import { tr } from "@/lib/i18n/config";
import { alternates } from "@/lib/seo";
import { getSettings } from "@/lib/settings";
import { getCurrentUser } from "@/lib/auth/session";
import { getAllProducts } from "@/lib/catalog/queries";
import { jobForViewer, stringOptions, stringingPricing } from "@/lib/stringing/server";
import { RACKET_BRANDS, TENSION_MAX, TENSION_MIN } from "@/lib/stringing/shared";
import { PageIntro } from "@/components/lists/PageIntro";
import { ButtonLink } from "@/components/ui/Button";
import { BookingWizard } from "@/components/stringing/BookingWizard";
import { QuickBookTrigger } from "@/components/stringing/QuickBooking";
import { newDraft, OTHER_BRAND, type Draft } from "@/lib/stringing/draft";

export async function generateMetadata({ params }: PageProps<"/[locale]/stringing/book">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const { d } = getI18n(locale);
  return { title: d.stringing.bookTitle, description: d.stringing.metaDescription, alternates: alternates(locale, "/stringing/book") };
}

const str = (v: string | string[] | undefined) => (typeof v === "string" ? v : null);

export default async function BookPage({ params, searchParams }: PageProps<"/[locale]/stringing/book">) {
  const locale = await resolveLocale(params);
  const sp = await searchParams;
  const { d, href } = getI18n(locale);
  const t = d.stringing;
  const settings = await getSettings();
  const cfg = settings.stringing;
  const user = await getCurrentUser();
  const strings = await stringOptions(locale);
  const offered = new Set(strings.map((s) => s.id));
  const all = await getAllProducts(locale);

  // Racket brands: the common ones plus every racket brand the shop sells.
  const shopBrands = all.filter((p) => p.specs.productType === "racket").map((p) => p.brand);
  const brands = [...new Set([...RACKET_BRANDS, ...shopBrands])].sort((a, b) => a.localeCompare(b));
  const brandChoice = (b: string) => (brands.includes(b) ? { brandChoice: b, otherBrand: "" } : { brandChoice: OTHER_BRAND, otherBrand: b });

  // Prefill: ?repeat=<number>&t=<token> (book again), ?racket=<slug>, ?string=<slug>, ?tension=<kg>
  let initial: Draft[] = [];
  const repeat = str(sp.repeat);
  const job = repeat ? await jobForViewer(repeat, str(sp.t), user?.id ?? null) : null;
  if (job) {
    initial = job.items.map((i) =>
      newDraft({
        ...brandChoice(i.racketBrand),
        racketModel: i.racketModel,
        quantity: i.quantity,
        // A quick booking ("advice") has no string or tension yet: the form starts from its defaults.
        mode: i.mode === "advice" ? "catalog" : i.mode,
        mainsId: i.mains?.productId != null && offered.has(i.mains.productId) ? i.mains.productId : null,
        crossesId: i.crosses?.productId != null && offered.has(i.crosses.productId) ? i.crosses.productId : null,
        ownString: i.ownString,
        ...(i.mode === "advice" ? {} : { tensionMains: i.tensionMains, tensionCrosses: i.tensionCrosses, sameCrosses: i.tensionMains === i.tensionCrosses }),
        unit: i.unit,
        preStretch: i.preStretch,
        overgrip: i.overgrip,
        stencil: i.stencil,
        notes: i.notes,
      }),
    );
  } else {
    const racket = all.find((p) => p.slug === str(sp.racket) && p.specs.productType === "racket");
    const string = strings.find((s) => s.slug === str(sp.string));
    const tension = Number(str(sp.tension));
    const draft: Partial<Draft> = {};
    if (racket) Object.assign(draft, brandChoice(racket.brand), { racketModel: racket.name.toLowerCase().startsWith(`${racket.brand.toLowerCase()} `) ? racket.name.slice(racket.brand.length + 1) : racket.name });
    if (string) draft.mainsId = string.id;
    if (Number.isFinite(tension) && tension >= TENSION_MIN && tension <= TENSION_MAX) Object.assign(draft, { tensionMains: tension, tensionCrosses: tension });
    if (Object.keys(draft).length) initial = [newDraft(draft)];
  }

  return (
    <div className="pb-28">
      <PageIntro
        title={t.bookTitle}
        eyebrow={t.eyebrow}
        lead={t.bookIntro}
        crumbs={[{ label: d.product.home, href: href("/") }, { label: t.title, href: href("/stringing") }, { label: t.bookTitle }]}
      />
      <div className="container-x">
        {cfg.enabled && cfg.dropOff.inStore && initial.length === 0 && (
          // The short way: two clicks, string and tension agreed with the stringer.
          <div className="mb-8 flex flex-col gap-3 rounded-[12px] border border-line bg-paper px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-ink-soft">{d.quick.banner}</p>
            <QuickBookTrigger variant="outline" size="sm" arrow={false} className="self-start sm:self-auto">
              {d.quick.bannerCta}
            </QuickBookTrigger>
          </div>
        )}
        {cfg.enabled ? (
          <BookingWizard
            strings={strings}
            pricing={await stringingPricing()}
            brands={brands}
            storeAddress={settings.store.address.trim()}
            turnaround={{ standard: cfg.turnaround ? tr(cfg.turnaround, locale) : "", express: cfg.express.turnaround ? tr(cfg.express.turnaround, locale) : "" }}
            today={new Date().toISOString().slice(0, 10)}
            initialItems={initial}
            contact={{ name: user?.name ?? "", email: user?.email ?? "", phone: "" }}
          />
        ) : (
          <div className="max-w-xl rounded-[12px] border border-line bg-paper p-6">
            <p className="text-lg font-medium">{t.disabledTitle}</p>
            <p className="mt-2 text-ink-soft">{t.disabledText}</p>
            <ButtonLink href={href("/contact")} className="mt-5">
              {d.nav.contact}
            </ButtonLink>
          </div>
        )}
      </div>
    </div>
  );
}
