import type { ProductSummary } from "@/lib/catalog/types";
import { ProductCard } from "./ProductCard";
import { cn } from "@/lib/cn";

export function ProductGrid({ products, className, priorityCount = 4, columns = 4 }: { products: ProductSummary[]; className?: string; priorityCount?: number; columns?: 3 | 4 }) {
  return (
    <ul className={cn("grid grid-cols-2 gap-x-3 gap-y-9 sm:gap-x-5 md:grid-cols-3", columns === 4 && "xl:grid-cols-4", className)}>
      {products.map((p, i) => (
        <li key={p.id} className="flex animate-fade-in" style={{ animationDelay: `${Math.min(i, 12) * 35}ms` }}>
          <ProductCard
            product={p}
            priority={i < priorityCount}
            className="w-full"
            sizes={columns === 4 ? "(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 48vw" : "(min-width: 768px) 28vw, 48vw"}
          />
        </li>
      ))}
    </ul>
  );
}
