<div align="center">

<img src="public/img/app-192.png" width="96" height="96" alt="Vote for Komol logo" />

# Vote for Komol

**The official campaign website of ফয়সল ইনাম কমল (Foysal Inam Komol)**<br />
Chairman candidate · 06 No. Rajganj Union Parishad · Begumganj, Noakhali

<p>
  <a href="https://voteforkomol.srjr.workers.dev"><img alt="Live site" src="https://img.shields.io/badge/live-voteforkomol.srjr.workers.dev-0a7a3d?style=for-the-badge&logo=cloudflare&logoColor=white" /></a>
</p>

<p>
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white" />
  <img alt="React 19" src="https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white" />
  <img alt="TypeScript strict" src="https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white" />
  <img alt="Tailwind CSS 4" src="https://img.shields.io/badge/Tailwind_CSS-4-06b6d4?logo=tailwindcss&logoColor=white" />
  <img alt="MediaPipe" src="https://img.shields.io/badge/MediaPipe-on--device_AI-ff6f00?logo=google&logoColor=white" />
  <img alt="Cloudflare Workers" src="https://img.shields.io/badge/Cloudflare-Workers-f38020?logo=cloudflare&logoColor=white" />
  <a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/license-MIT-yellow" /></a>
</p>

<p><b>বাংলা-প্রথম</b> · mobile-first · works on cheap phones and slow networks · no sign-up, no tracking</p>

<img src=".github/assets/screens.webp" alt="Home, manifesto, poster maker and biography screens on a phone" width="100%" />

<sub>🗳️ Election day: <b>21 January 2027</b></sub>

</div>

---

## ✨ Highlights

| | Feature | What it does |
|---|---|---|
| ⭕ | **Profile picture frame** | Put a round campaign frame on your own photo, save it, and follow the steps to set it on Facebook. Made entirely on your phone. |
| 🖼️ | **Supporter poster maker** | Pick a photo, crop it, choose one of six designs and add your name. The background is removed **on your phone**, so the photo never leaves the device. Download or share in one tap. |
| ✂️ | **Smart crop** | Finds your face automatically (even small faces in wide photos) and frames it. Drag, pinch, zoom and rotate. |
| 📣 | **কমলের বার্তা** | The candidate's own messages and speeches on the home page, Facebook-style, posted by the campaign team. |
| 💬 | **কেন কমল? (Why Komol?)** | Supporters write why they back the candidate, with no login. Posts are published only after a moderator approves them. The team can pin the best ones to the top. |
| 🪪 | **Quote photocards** | Any message or supporter post becomes a 1080×1350 share card, drawn on the phone. Pick from seven designs (six for supporter posts), see the finished card, then share or download it. Long text is copied to the clipboard so it can be pasted into the post. |
| ❤️ | **Hearts** | Visitors can give a post a heart without logging in. A random code in the browser keeps it to one per post; no names or raw IP addresses are stored. |
| 🛡️ | **Staff panel (`/admin`)** | Per-person login for admins and moderators: approve, reject, edit, pin, write messages and manage the team. |
| 📊 | **Usage stats** | The staff panel shows visits and page views (Cloudflare Web Analytics, no cookies) and how many posters, frames and photocards were made: plain daily totals, nothing about who made them. |
| 📜 | **Manifesto (ইশতেহার)** | 12 priorities with icons, a three-phase plan and the candidate's pledge. Links open the right section directly. |
| 👤 | **Biography (পরিচিতি)** | Key facts, a timeline and the candidate's story. |
| ☎️ | **Contact** | Tap-to-call numbers and social links. |
| ⏳ | **Live countdown** | Days, hours and minutes left until election day. |
| 🌐 | **Bangla + English** | Bangla at the root URL, English at `/en`. Every string is translated. |
| 🔗 | **Share everywhere** | One share menu (Facebook, WhatsApp, Messenger, copy, phone share sheet), Open Graph link previews, installable app icon. |

## 🧠 How the poster maker works

Everything runs in the browser. There is no upload server and no image API.

```mermaid
flowchart LR
    A[📷 Photo] --> B[Crop dialog<br/>auto-framed on the face]
    B --> C[BlazeFace<br/>eyes · width · tilt]
    C --> D[Selfie segmenter<br/>full image + head crop]
    D --> E[Guided filter<br/>hair-level edges]
    E --> F[Colour-spill removal<br/>+ alpha shaping]
    F --> G[Canvas compositor<br/>background → you → frame → name]
    G --> H[⬇️ Download / 📣 Share]
```

- **Two-pass segmentation.** The whole photo is segmented once, then a square crop around the head is segmented again at higher detail. The two masks are blended with a feathered seam.
- **Edge refinement.** A colour guided filter is solved on a small grid and applied at full resolution. This snaps the mask to hair and shoulders, and a spill pass removes the old background's colour from the edges.
- **Face alignment.** Eye positions and face width scale, rotate and place each supporter at the same spot in every template.
- **Fast on low-end phones.** About 0.4 s on a desktop and about 2 s on a 6× throttled CPU. The models are only about 470 KB and are self-hosted with long cache headers.

## 🏗️ Architecture

```mermaid
flowchart TB
    subgraph Edge["Cloudflare Workers (OpenNext) — free plan"]
        W[Worker] --> S[(Static assets<br/>pre-rendered pages,<br/>models, templates)]
        W --> API[Route handlers<br/>src/app/api]
        API --> D1[(D1 · SQLite<br/>posts · staff · photos)]
        API --> T[Turnstile<br/>spam check]
    end
    U[📱 Visitor's phone] -->|HTML · JS · fonts| W
    U -->|small JSON feeds| API
    U -.->|on-device AI + canvas<br/>posters, photocards| U
```

- **Static first.** Every page is pre-rendered at build time (SSG) for both languages. Feeds load client-side from small JSON route handlers.
- **Cheap per visit.** Links don't prefetch (`src/components/link.tsx`), so a visit costs 1–2 worker requests (the free plan allows 100k a day). Photos are served with immutable caching.
- **Database.** Cloudflare D1 via [Drizzle ORM](https://orm.drizzle.team). Schema: `src/db/schema.ts`; migrations: `drizzle/`. Photos are small WebP blobs in an `images` table, so no R2 bucket or payment card is needed. Plain SQLite keeps it portable.
- **Staff auth.** Email + password (PBKDF2 via WebCrypto), hashed session tokens in D1, HttpOnly cookie, rate-limited login, Origin checks on every write. Roles: `admin` (team) and `mod` (moderation, messages).
- **Public forms.** No accounts: the supporter's details are remembered only in their own browser. Spam is stopped by Turnstile, a per-IP rate limit (the IP is stored only as a salted hash) and moderation.
- **Locale routing without middleware.** `/poster` is rewritten to `/bn/poster`, `/bn/*` redirects to the clean URL, and English lives under `/en`.
- **Readable Bangla numbers.** A 4 KB subset font (Baloo Da 2 digits only) is injected via `unicode-range`, because the body font's ১ and ২ are hard to tell apart.

## 🧰 Tech stack

| Layer | Tools |
|---|---|
| Framework | [Next.js 16](https://nextjs.org) App Router · React 19 · TypeScript (strict) |
| Styling | Tailwind CSS v4 · lucide-react icons · Hind Siliguri + Baloo Da 2 |
| On-device AI | [MediaPipe Tasks Vision](https://ai.google.dev/edge/mediapipe) (BlazeFace + selfie segmenter, WASM) |
| Data | Cloudflare D1 (SQLite) · Drizzle ORM · zod |
| Hosting | [Cloudflare Workers](https://workers.cloudflare.com) via [`@opennextjs/cloudflare`](https://opennext.js.org/cloudflare) · Turnstile |
| Quality | ESLint · `tsc` type checks · Playwright tests on a 390×844 phone viewport |

## 📁 Project structure

```text
src/
├── app/[lang]/          # pages: home, manifesto, about, contact, poster, keno-komol, slip, privacy, admin
├── app/api/             # JSON route handlers (public feeds, supporter posts, images, /api/admin/*)
├── components/          # top bar, bottom nav, share sheet, footer, countdown, Turnstile, link…
├── content/             # campaign text (manifesto, biography, contact) in bn + en
├── db/                  # Drizzle schema, D1 client, image store
├── features/
│   ├── poster/          # vision.ts (AI), compose.ts (canvas), crop dialog, templates
│   ├── photocard/       # 1080×1350 quote cards: layout, compose, share/download buttons
│   ├── komol-posts/     # কমলের বার্তা feed
│   ├── supporters/      # কেন কমল? form, wall, pinned posts
│   ├── admin/           # staff panel tabs (incl. stats: visitors card, day charts)
│   ├── stats/           # anonymous usage counter + Cloudflare Web Analytics query
│   └── auth/            # passwords, sessions, guard
├── i18n/                # locale config + bn/en dictionaries (en is typed against bn)
└── lib/                 # site config, share-image, rate limit, Turnstile, API helpers
drizzle/                 # SQL migrations (applied with wrangler)
scripts/create-admin.mts # create the first admin / reset a password
public/
├── models/              # BlazeFace + selfie segmenter (.tflite)
├── templates/t1…t6/     # poster layers: below / above / thumb
├── fonts/               # Bangla digit subset
└── img/                 # icons, candidate photos, link-preview image
```

## 🚀 Getting started

Requires **Node.js 20.9+** (developed on Node 26) and a free Cloudflare account for deploying.

### Run it locally

```bash
git clone https://github.com/SrothJr/voteforkomol.git
cd voteforkomol
npm install

# 1. Local secrets: IP_SALT (any long random string) + Turnstile's always-pass test secret
cp .dev.vars.example .dev.vars

# 2. Create the local database (stored under .wrangler/, never committed)
npx wrangler d1 migrations apply voteforkomol --local

# 3. Create a local admin — prints a generated password once
node scripts/create-admin.mts admin@test.local "Test Admin" admin --local

# 4. Run it
npm run preview      # Cloudflare runtime (workerd) on http://localhost:8787 — closest to production
npm run dev          # or the Next.js dev server on http://localhost:3000
```

Log in at `/admin`. On `localhost` and private LAN addresses the site uses Turnstile's test key automatically.
To test on a phone, run `npx opennextjs-cloudflare preview --ip 0.0.0.0` after a preview build and open `http://<your-PC-IP>:8787`.

| Script | Purpose |
|---|---|
| `npm run dev` | Development server (copies the MediaPipe WASM first) |
| `npm run typecheck` | Generate route types and run `tsc` |
| `npm run lint` | ESLint |
| `npm run preview` | Build for Cloudflare and run it locally in `workerd` |
| `npm run deploy` | Build and deploy to Cloudflare Workers |
| `npm run cf-typegen` | Regenerate `cloudflare-env.d.ts` after changing `wrangler.jsonc` |

### Deploy your own copy (Cloudflare free plan)

```bash
npx wrangler login

# Database — put the printed database_id into wrangler.jsonc
npx wrangler d1 create voteforkomol
npx wrangler d1 migrations apply voteforkomol --remote

# Secrets (values never go into the repo)
openssl rand -hex 32 | npx wrangler secret put IP_SALT
npx wrangler secret put TURNSTILE_SECRET        # from a Turnstile widget for your hostname
# Optional — visitor numbers in the staff panel (API token: Account → Account Analytics → Read)
npx wrangler secret put CF_ACCOUNT_ID
npx wrangler secret put CF_ANALYTICS_TOKEN

npm run deploy
node scripts/create-admin.mts you@example.com "Your Name" admin --remote
```

Then set your own values in `src/lib/site.ts`: `url` (your workers.dev or custom domain) and `turnstileSiteKey` (the widget's public site key).
For visitor stats, add your site in Cloudflare → Analytics & Logs → Web Analytics and put the snippet's token in
`webAnalyticsToken` (empty = off; it only loads on the hostname in `url`).

**Database changes:** edit `src/db/schema.ts` → `npx drizzle-kit generate --name <change>` → apply with
`npx wrangler d1 migrations apply voteforkomol --local` (then `--remote` before deploying).
**Backups:** `npx wrangler d1 export voteforkomol --remote --output backups/d1-$(date +%F).sql`. The `backups/` folder is git-ignored because it holds personal data.

## 🔒 Privacy by design

- 📷 **Photos for posters and photocards never leave the phone.** Face detection, background removal and drawing all happen in the browser.
- 💬 **Supporter posts are moderated.** Nothing is public until approved. Photos of rejected posts are deleted, and no phone or NID numbers are asked for.
- 🚫 **No visitor accounts and no tracking cookies.** Visits are counted with cookieless Cloudflare Web Analytics; poster/frame/photocard use is counted as plain daily totals (only the event name is sent). The only cookie is the staff login. IP addresses are kept only as salted hashes for spam limits. See the site's `/privacy` page.
- 🗂️ **No personal data in this repository.** Voter lists, database files, backups and secrets are git-ignored.

## 🗺️ Roadmap

- [x] Supporter poster maker with on-device background removal
- [x] Crop step, brightness control and share captions
- [x] Manifesto, biography and contact pages
- [x] Bangla/English, link previews, installable app icon
- [x] Staff panel with per-person logins and roles
- [x] কমলের বার্তা — candidate's messages on the home page
- [x] কেন কমল? — moderated supporter wall with pinned posts
- [x] Quote photocards for sharing
- [x] Privacy page
- [x] Usage stats and visitor numbers in the staff panel
- [ ] Voter search → personal voter slip (PNG + print/PDF)
- [ ] Election symbol once allotted

## 📄 License

Code is released under the [MIT License](LICENSE).
Campaign text, the candidate's photos, names and poster artwork belong to the campaign and are **not** covered by the license.

<div align="center">
<br />
<b>কমল ভাইকে চেয়ারম্যান হিসেবে দেখতে চাই</b><br />
<sub>Made with ❤️ for Rajganj</sub>
</div>
