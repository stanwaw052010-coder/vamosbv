import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { resolveLocale, getI18n } from "@/lib/i18n/server";
import { tr } from "@/lib/i18n/config";
import { alternates } from "@/lib/seo";
import { getSettings } from "@/lib/settings";
import { PageIntro } from "@/components/lists/PageIntro";
import { Markdown } from "@/components/content/Markdown";

const DOCS = ["privacy", "terms"] as const;
type Doc = (typeof DOCS)[number];
const isDoc = (v: string): v is Doc => (DOCS as readonly string[]).includes(v);

export async function generateMetadata({ params }: PageProps<"/[locale]/legal/[doc]">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const { doc } = await params;
  if (!isDoc(doc)) return {};
  const { d } = getI18n(locale);
  return { title: doc === "privacy" ? d.legal.privacyTitle : d.legal.termsTitle, alternates: alternates(locale, `/legal/${doc}`) };
}

export default async function LegalPage({ params }: PageProps<"/[locale]/legal/[doc]">) {
  const locale = await resolveLocale(params);
  const { doc } = await params;
  if (!isDoc(doc)) notFound();
  const { d, href } = getI18n(locale);
  const title = doc === "privacy" ? d.legal.privacyTitle : d.legal.termsTitle;
  const body = (await getSettings()).policies[doc];
  return (
    <>
      <PageIntro title={title} crumbs={[{ label: d.product.home, href: href("/") }, { label: title }]} />
      <div className="container-x pb-24">
        <div className="max-w-3xl">
          {body ? <Markdown source={tr(body, locale)} /> : <p className="rounded-[10px] border border-dashed border-line-strong px-6 py-5 text-ink-soft">{d.legal.pending}</p>}
        </div>
      </div>
    </>
  );
}
