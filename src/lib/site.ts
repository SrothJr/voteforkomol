/** Election symbols (মার্কা) the site has artwork for: see src/features/symbol/symbols.ts. */
export type SymbolId = "motorcycle" | "table-clock" | "duck";

/** Campaign facts used across the site. Change here, not in components. */
export const site = {
  // ▼▼ THE ELECTION SYMBOL. This one line changes it everywhere: pages, posters, frames, photocards, slip, link previews, FAQ.
  // PLACEHOLDER until the returning officer allots it (after 4 Jan 2027). null = the site shows no symbol at all.
  symbol: "motorcycle" as SymbolId | null,
  url: "https://voteforkomol.srjr.workers.dev", // Cloudflare workers.dev address; change when a custom domain is added
  electionDate: "2027-01-21T08:00:00+06:00", // polls open 8 AM Bangladesh time
  // Cloudflare Turnstile (spam check on public forms). Site keys are public, safe to ship.
  // The real key only works on the hostnames registered for the widget (voteforkomol.srjr.workers.dev);
  // on localhost the widget uses Cloudflare's always-pass test key instead (see turnstileKeyFor).
  turnstileSiteKey: "0x4AAAAAAGpb65rzwplzd18x",
  turnstileTestSiteKey: "1x00000000000000000000AA",
  // কেন কমল? supporter wall on/off. Set false to pause it
  // (hides the bottom-nav tab, home links, the /keno-komol page and the public supporter-posts API).
  kenoKomolEnabled: true,
  // Voter slip search on/off. false = /slip shows the old "coming soon" page, the home link gets the "soon" badge,
  // and POST /api/voters/search refuses (503). Voter data and code stay in place. Paused 2026-12-19, reopen after 4 Jan 2027.
  voterSlipOpen: false,
  // Ownership codes for Google Search Console / Bing Webmaster Tools (the content="…" part of the meta tag they give).
  // Public values, shown in every page's <head>. Empty = tag left out.
  googleVerification: "GUJ71FBdnl60KjogyGoEYiklnT4W_EFRI417_qgGWwA",
  bingVerification: "",
  // Cloudflare Web Analytics token (dashboard → Analytics & Logs → Web Analytics → add site → "token" in the snippet).
  // Public value, safe to ship. Empty = off. Loaded only on the live hostname (see WebAnalytics).
  webAnalyticsToken: "2d5c2dc8e12b472da2098d809ce7d7f0",
};

/** Real Turnstile key on the live site, test key on local dev/preview (localhost or a phone on the LAN). */
export function turnstileKeyFor(hostname: string): string {
  const local = /^(localhost|127\.0\.0\.1|\[::1\]|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/;
  return local.test(hostname) ? site.turnstileTestSiteKey : site.turnstileSiteKey;
}

const bnDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

/** Convert ASCII digits to Bangla digits: "21" → "২১". */
export function toBnDigits(value: string | number): string {
  return String(value).replace(/[0-9]/g, (d) => bnDigits[Number(d)]);
}

export function formatNumber(value: number, lang: "bn" | "en"): string {
  return lang === "bn" ? toBnDigits(value) : String(value);
}
