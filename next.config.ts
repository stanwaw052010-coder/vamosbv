import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The libSQL client loads a native module for local SQLite files: keep it out of the server bundle.
  serverExternalPackages: ["@libsql/client", "libsql"],
  poweredByHeader: false,
  images: {
    // Demo product imagery is generated SVG; the store's own photos ship in /products and /home; uploads live in /uploads or Vercel Blob.
    dangerouslyAllowSVG: true,
    contentDispositionType: "inline",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    localPatterns: [{ pathname: "/demo/**" }, { pathname: "/products/**" }, { pathname: "/home/**" }, { pathname: "/uploads/**" }],
    // Photos uploaded in the admin when Vercel Blob is connected.
    remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com", pathname: "/uploads/**" }],
    formats: ["image/avif", "image/webp"],
    // 75 is the default; 90 for the large editorial photos (home gift cards, sign-in panel).
    qualities: [75, 90],
  },
  experimental: {
    globalNotFound: true,
    serverActions: { bodySizeLimit: "40mb" },
  },
};

export default nextConfig;
