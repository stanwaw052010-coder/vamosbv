"use client";
import { SearchX } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { useCatalogNav } from "./CatalogNav";
import { Button } from "@/components/ui/Button";

export function EmptyResults() {
  const { d } = useI18n();
  const { clear } = useCatalogNav();
  return (
    <div className="flex flex-col items-center rounded-[8px] border border-dashed border-line-strong px-6 py-20 text-center">
      <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-sand">
        <SearchX className="h-6 w-6 text-ink-soft" strokeWidth={1.5} />
      </span>
      <p className="mt-5 text-lg font-medium">{d.catalog.noResults}</p>
      <p className="mt-1.5 text-sm text-ink-mute">{d.catalog.noResultsHint}</p>
      <Button variant="outline" onClick={clear} className="mt-7">
        {d.catalog.clearAll}
      </Button>
    </div>
  );
}
