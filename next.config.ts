import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // better-sqlite3 is a native module: keep it out of the server bundle.
  serverExternalPackages: ["better-sqlite3"],
  poweredByHeader: false,
  images: {
    // Demo product imagery is generated SVG; uploaded photos are served from /uploads.
    dangerouslyAllowSVG: true,
    contentDispositionType: "inline",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    localPatterns: [{ pathname: "/demo/**" }, { pathname: "/uploads/**" }],
    formats: ["image/avif", "image/webp"],
  },
  experimental: {
    globalNotFound: true,
    serverActions: { bodySizeLimit: "40mb" },
  },
};

export default nextConfig;
