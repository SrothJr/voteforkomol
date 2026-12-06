<div align="center">

<img src="public/img/icon-192.png" width="96" height="96" alt="Vote for Komol logo" />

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
| 🖼️ | **Supporter poster maker** | Pick a photo, crop it, choose one of six designs and add your name. The background is removed **on your phone**, so the photo never leaves the device. Download or share in one tap. |
| ✂️ | **Smart crop** | Finds your face automatically (even small faces in wide photos) and frames it. Drag, pinch, zoom and rotate. |
| 📣 | **One share menu everywhere** | Facebook, WhatsApp, Messenger, copy link and the phone's own share sheet, with ready-made Bangla captions. |
| 📜 | **Manifesto (ইশতেহার)** | 12 priorities with icons, a three-phase plan and the candidate's pledge. Links open the right section directly. |
| 👤 | **Biography (পরিচিতি)** | Key facts, a timeline and the candidate's story. |
| ☎️ | **Contact** | Tap-to-call numbers and social links. |
| ⏳ | **Live countdown** | Days, hours and minutes left until election day. |
| 🌐 | **Bangla + English** | Bangla at the root URL, English at `/en`. Every string is translated. |
| 🔗 | **Rich link previews** | Custom Open Graph image, so links look good on Facebook and WhatsApp. |
| 📱 | **Installable** | Web app manifest and icons; add it to the home screen like an app. |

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
    subgraph Edge["Cloudflare Workers (OpenNext)"]
        W[Worker] --> S[(Static assets<br/>pre-rendered pages,<br/>models, templates)]
    end
    U[📱 Voter's phone] -->|HTML · JS · fonts| W
    U -.->|on-device AI<br/>MediaPipe WASM| U
```

- **Static first.** Every page is pre-rendered at build time (SSG) for both languages and served from Cloudflare's edge, so it stays fast and close to free at campaign scale.
- **Locale routing without middleware.** `/poster` is rewritten to `/bn/poster`, `/bn/*` redirects to the clean URL, and English lives under `/en`.
- **Readable Bangla numbers.** A 4 KB subset font (Baloo Da 2 digits only) is injected via `unicode-range`, because the body font's ১ and ২ are hard to tell apart.
- **Accessible, thumb-friendly UI.** Facebook-style cards, a 5-tab bottom bar, big labelled buttons and safe-area insets.

## 🧰 Tech stack

| Layer | Tools |
|---|---|
| Framework | [Next.js 16](https://nextjs.org) App Router · React 19 · TypeScript (strict) |
| Styling | Tailwind CSS v4 · lucide-react icons · Hind Siliguri + Baloo Da 2 |
| On-device AI | [MediaPipe Tasks Vision](https://ai.google.dev/edge/mediapipe) (BlazeFace + selfie segmenter, WASM) |
| Hosting | [Cloudflare Workers](https://workers.cloudflare.com) via [`@opennextjs/cloudflare`](https://opennext.js.org/cloudflare) |
| Quality | ESLint · `tsc` type checks · Playwright smoke tests on a 390×844 phone viewport |

## 📁 Project structure

```text
src/
├── app/[lang]/          # pages: home, manifesto, about, contact, poster, slip
├── components/          # top bar, bottom nav, share sheet, footer, countdown…
├── content/             # campaign text (manifesto, biography, contact) in bn + en
├── features/poster/     # vision.ts (AI), compose.ts (canvas), crop dialog, templates
├── i18n/                # locale config + bn/en dictionaries (en is typed against bn)
└── lib/site.ts          # site URL and metadata
public/
├── models/              # BlazeFace + selfie segmenter (.tflite)
├── templates/t1…t6/     # poster layers: below / above / thumb
├── fonts/               # Bangla digit subset
└── img/                 # icons, candidate photos, link-preview image
```

## 🚀 Getting started

Requires **Node.js 20.9+**.

```bash
git clone https://github.com/SrothJr/voteforkomol.git
cd voteforkomol
npm install
npm run dev          # http://localhost:3000
```

| Script | Purpose |
|---|---|
| `npm run dev` | Development server (copies the MediaPipe WASM first) |
| `npm run build` | Production build |
| `npm run typecheck` | Generate route types and run `tsc` |
| `npm run lint` | ESLint |
| `npm run preview` | Build for Cloudflare and run it locally in `workerd` |
| `npm run deploy` | Build and deploy to Cloudflare Workers (needs `npx wrangler login`) |

## 🔒 Privacy by design

- 📷 **Photos never leave the phone.** Face detection, background removal and poster drawing all happen in the browser.
- 🚫 **No accounts, no cookies, no analytics trackers.** A counter for download file names is kept only in the browser.
- 🗂️ **Voter data stays out of this repository.** The upcoming voter-slip search will run against a private database with rate limits and no bulk listing.

## 🗺️ Roadmap

- [x] Supporter poster maker with on-device background removal
- [x] Crop step, brightness control and share captions
- [x] Manifesto, biography and contact pages
- [x] Bangla/English, link previews, installable app icon
- [ ] Voter search → personal voter slip (PNG + print/PDF)
- [ ] Notices and upcoming events
- [ ] Moderated suggestion box for voters
- [ ] Campaign blog
- [ ] Election symbol once allotted

## 📄 License

Code is released under the [MIT License](LICENSE).
Campaign text, the candidate's photos, names and poster artwork belong to the campaign and are **not** covered by the license.

<div align="center">
<br />
<b>কমল ভাইকে চেয়ারম্যান হিসেবে দেখতে চাই</b><br />
<sub>Made with ❤️ for Rajganj</sub>
</div>
