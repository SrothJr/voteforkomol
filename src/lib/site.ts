/** Campaign facts used across the site. Change here, not in components. */
export const site = {
  url: "https://voteforkomol.srjr.workers.dev", // Cloudflare workers.dev address; change when a custom domain is added
  electionDate: "2027-01-21T08:00:00+06:00", // polls open 8 AM Bangladesh time
  // Cloudflare Turnstile (spam check on public forms). Public key, safe to ship. The default is Cloudflare's
  // test key that always passes; set the real one (dashboard → Turnstile) before the first deploy of the forms.
  turnstileSiteKey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "1x00000000000000000000AA",
};

const bnDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

/** Convert ASCII digits to Bangla digits: "21" → "২১". */
export function toBnDigits(value: string | number): string {
  return String(value).replace(/[0-9]/g, (d) => bnDigits[Number(d)]);
}

export function formatNumber(value: number, lang: "bn" | "en"): string {
  return lang === "bn" ? toBnDigits(value) : String(value);
}
