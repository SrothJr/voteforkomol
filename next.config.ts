import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const nextConfig: NextConfig = {
  // Images in /public are already optimised WebP; skip the paid image-resizing service.
  images: { unoptimized: true },
  // Bangla lives at the root ("/poster"), English under "/en/poster". Pages live in app/[lang],
  // so root paths are rewritten to /bn/... (afterFiles: public files are served first).
  // /api is excluded: afterFiles rewrites run BEFORE dynamic routes, so /api/x/[id] would become /bn/api/... (404).
  async rewrites() {
    return {
      beforeFiles: [],
      afterFiles: [
        { source: "/", destination: "/bn" },
        { source: "/:path((?!(?:en|bn|api)(?:/|$)).*)", destination: "/bn/:path" },
      ],
      fallback: [],
    };
  },
  async redirects() {
    return [
      { source: "/bn", destination: "/", permanent: true },
      { source: "/bn/:path*", destination: "/:path*", permanent: true },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

// Lets `next dev` use Cloudflare bindings (D1 etc.) once we add them.
initOpenNextCloudflareForDev();
