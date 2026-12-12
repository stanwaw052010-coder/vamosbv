import { renderProduct } from "./engine";
import type { RenderSpec, RenderView } from "./types";

export function svgResponse(spec: RenderSpec | undefined | null, viewParam: string) {
  const view = Number(viewParam.replace(/\.svg$/, "")) as RenderView;
  if (!spec || ![1, 2, 3, 4, 5].includes(view)) return new Response("Not found", { status: 404 });
  return new Response(renderProduct(spec, view), {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
    },
  });
}
