import Link from "next/link";
import type { CategoryNode, ProductSummary } from "@/lib/catalog/types";
import type { Locale } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";
import { applyFilters, buildFacets, PAGE_SIZE, parseFilters, sortProducts } from "@/lib/catalog/filtering";
import { ProductGrid } from "@/components/product/ProductGrid";
import { Breadcrumbs, type Crumb } from "@/components/ui/Breadcrumbs";
import { CatalogNavProvider, PendingArea } from "./CatalogNav";
import { CatalogToolbar } from "./CatalogToolbar";
import { FilterPanel } from "./FilterPanel";
import { LoadMore } from "./LoadMore";
import { EmptyResults } from "./EmptyResults";
import { cn } from "@/lib/cn";

type Props = {
  locale: Locale;
  searchParams: Record<string, string | string[] | undefined>;
  products: ProductSummary[];
  title: string;
  eyebrow?: string;
  description?: string;
  crumbs: Crumb[];
  filterKeys: string[];
  /** Top-level categories offered as a facet (all-products and search views). */
  categoryFacet?: CategoryNode[];
  /** Sibling/child links shown under the title. */
  links?: { href: string; label: string; count: number; active?: boolean }[];
  art?: string | null;
  tone?: "default" | "sale";
  /** When searching, results are already ranked — keep relevance order unless the user picks a sort. */
  ranked?: boolean;
};

export function CatalogView(props: Props) {
  const { locale, products, searchParams } = props;
  const { d } = getI18n(locale);
  const f = parseFilters(searchParams);
  const filtered = applyFilters(products, f);
  const sorted = props.ranked && !searchParams.sort ? filtered : sortProducts(filtered, f.sort);
  const shown = sorted.slice(0, f.page * PAGE_SIZE);
  const facets = buildFacets(
    products,
    f,
    props.filterKeys,
    locale,
    { brand: d.catalog.brand, price: d.catalog.price, inStock: d.catalog.inStockOnly, onSale: d.catalog.onSale, categories: d.catalog.categories },
    { categories: props.categoryFacet?.map((c) => ({ slug: c.slug, name: c.name })) },
  );

  return (
    <CatalogNavProvider>
      <header className={cn("relative overflow-hidden", props.tone === "sale" ? "bg-clay text-chalk on-dark" : "bg-paper")}>
        <div className="container-x relative grid gap-8 pb-10 pt-8 sm:pb-14 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <Breadcrumbs items={props.crumbs} tone={props.tone === "sale" ? "light" : "dark"} />
            {props.eyebrow && <p className={cn("t-eyebrow mt-8", props.tone === "sale" ? "text-chalk/75" : "text-court-600")}>{props.eyebrow}</p>}
            <h1 className={cn("t-display text-[clamp(2.6rem,7vw,6rem)]", props.eyebrow ? "mt-3" : "mt-8")}>{props.title}</h1>
            {props.description && <p className={cn("mt-5 max-w-xl text-[1.0625rem] leading-relaxed", props.tone === "sale" ? "text-chalk/85" : "text-ink-soft")}>{props.description}</p>}
            {props.links && props.links.length > 0 && (
              <ul className="scrollbar-none -mx-[var(--gutter)] mt-8 flex gap-2 overflow-x-auto px-[var(--gutter)] lg:mx-0 lg:flex-wrap lg:px-0">
                {props.links.map((l) => (
                  <li key={l.href} className="shrink-0">
                    <Link
                      href={l.href}
                      aria-current={l.active ? "page" : undefined}
                      className={cn(
                        "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm transition-colors",
                        l.active ? "border-court-900 bg-court-900 text-chalk" : "border-line-strong bg-chalk hover:border-ink",
                      )}
                    >
                      {l.label}
                      <span className={cn("text-xs tabular", l.active ? "text-chalk/60" : "text-ink-mute")}>{l.count}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {props.art && (
            // Drawn demo art bleeds off the right edge; a photo is shown whole, centred.
            <div className={cn("pointer-events-none absolute bottom-0 top-0 hidden w-[34%] max-w-[30rem] lg:block", props.art.endsWith(".svg") ? "-right-10" : "right-0")} aria-hidden>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={props.art} alt="" className={cn("h-full w-full object-cover [mask-image:linear-gradient(90deg,transparent,#000_35%)]", props.art.endsWith(".svg") ? "object-left" : "object-center")} />
            </div>
          )}
        </div>
      </header>

      <div className="container-x grid gap-10 pb-24 pt-6 lg:grid-cols-[16rem_1fr] xl:grid-cols-[17.5rem_1fr] xl:gap-14">
        <aside className="hidden lg:block" aria-label={d.catalog.filters}>
          <div className="sticky top-[calc(var(--header-h)+1.5rem)] max-h-[calc(100dvh-var(--header-h)-3rem)] overflow-y-auto pb-8 pr-2 [scrollbar-width:thin]">
            <p className="t-eyebrow border-b border-line pb-4 pt-3.5 text-ink-soft">{d.catalog.filters}</p>
            <FilterPanel facets={facets} />
          </div>
        </aside>
        <section aria-label={props.title} className="min-w-0">
          <CatalogToolbar facets={facets} total={sorted.length} sort={f.sort} />
          <PendingArea className="mt-8">
            {shown.length ? <ProductGrid products={shown} columns={3} /> : <EmptyResults />}
          </PendingArea>
          <LoadMore shown={shown.length} total={sorted.length} page={f.page} />
        </section>
      </div>
    </CatalogNavProvider>
  );
}
