import type { MetadataRoute } from "next";

export const dynamic = "force-static";

// Lets people "Add to Home screen" with the campaign icon.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ফয়সল ইনাম কমল — চেয়ারম্যান পদপ্রার্থী",
    short_name: "কমল ভাই",
    start_url: "/",
    display: "standalone",
    background_color: "#f0f2f5",
    theme_color: "#0a7a35",
    icons: [
      { src: "/img/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/img/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
