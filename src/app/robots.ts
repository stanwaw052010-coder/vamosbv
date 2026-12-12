import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { absolute } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  // A demo deployment must not be indexed (illustrative products and prices).
  if (site.demoMode) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api/", "/*/account", "/*/checkout", "/*/cart", "/*/order/", "/*/wishlist", "/*/compare", "/*?*sort=", "/*?*q="],
    },
    sitemap: absolute("/sitemap.xml"),
  };
}
