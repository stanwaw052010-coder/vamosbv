"use client";
import { useI18n } from "@/lib/i18n/client";
import { useCatalogNav } from "./CatalogNav";
import { Button } from "@/components/ui/Button";

export function LoadMore({ shown, total, page }: { shown: number; total: number; page: number }) {
  const { d, fmt } = useI18n();
  const { update, pending } = useCatalogNav();
  if (total === 0) return null;
  return (
    <div className="mt-16 flex flex-col items-center gap-4">
      <p className="text-sm text-ink-mute tabular">{fmt(d.catalog.showing, { shown, total })}</p>
      <div className="h-[2px] w-48 overflow-hidden rounded-full bg-line-strong">
        <div className="h-full bg-court-700 transition-[width] duration-700" style={{ width: `${(shown / total) * 100}%` }} />
      </div>
      {shown < total && (
        <Button variant="outline" onClick={() => update({ p: String(page + 1) })} disabled={pending} className="mt-2 min-w-44">
          {pending ? d.common.loading : d.catalog.loadMore}
        </Button>
      )}
    </div>
  );
}
