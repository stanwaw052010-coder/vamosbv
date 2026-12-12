import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { absolute, jsonLd } from "@/lib/seo";
import { cn } from "@/lib/cn";

export type Crumb = { label: string; href?: string };

/** Visible breadcrumb trail plus schema.org BreadcrumbList. */
export function Breadcrumbs({ items, tone = "dark", label = "Breadcrumb" }: { items: Crumb[]; tone?: "dark" | "light"; label?: string }) {
  return (
    <nav aria-label={label}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: items.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.label, ...(c.href ? { item: absolute(c.href) } : {}) })),
        })}
      />
      <ol className={cn("flex flex-wrap items-center gap-1.5 text-[0.8125rem]", tone === "dark" ? "text-ink-mute" : "text-chalk/70")}>
        {items.map((c, i) => (
          <li key={i} className="flex items-center gap-1.5">
            {i > 0 && <ChevronRight className="h-3 w-3 opacity-60" aria-hidden />}
            {c.href && i < items.length - 1 ? (
              <Link href={c.href} className={cn("transition-colors", tone === "dark" ? "hover:text-ink" : "hover:text-chalk")}>
                {c.label}
              </Link>
            ) : (
              <span aria-current="page" className={tone === "dark" ? "text-ink" : "text-chalk"}>
                {c.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
