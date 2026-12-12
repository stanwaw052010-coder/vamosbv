import Image from "next/image";
import { cn } from "@/lib/cn";

/** Product imagery: generated SVG renders are served as-is; uploaded photos are optimized by next/image. */
export function ProductImage({ src, alt, className, sizes = "(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw", priority, fill = true }: { src: string; alt: string; className?: string; sizes?: string; priority?: boolean; fill?: boolean }) {
  const isSvg = src.endsWith(".svg");
  return (
    <Image
      src={src}
      alt={alt}
      fill={fill}
      sizes={sizes}
      priority={priority}
      unoptimized={isSvg}
      className={cn("object-cover", className)}
      {...(!fill ? { width: 800, height: 1000 } : {})}
    />
  );
}
