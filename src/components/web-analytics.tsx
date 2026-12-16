"use client";

import { useEffect } from "react";
import { site } from "@/lib/site";

/**
 * Cloudflare Web Analytics (visitors, page views, countries, devices; no cookies).
 * Loaded after the page, only on the live site so local tests don't count; the beacon goes to Cloudflare, not our Worker.
 */
export function WebAnalytics() {
  useEffect(() => {
    if (!site.webAnalyticsToken || location.hostname !== new URL(site.url).hostname) return;
    const s = document.createElement("script");
    s.defer = true;
    s.src = "https://static.cloudflareinsights.com/beacon.min.js";
    s.setAttribute("data-cf-beacon", JSON.stringify({ token: site.webAnalyticsToken, spa: true }));
    document.body.appendChild(s);
  }, []);
  return null;
}
