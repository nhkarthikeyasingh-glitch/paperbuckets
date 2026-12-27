# PaperBuckets

**Free deep-research discovery, dynamic approach segregation, and dataset exploration workspace.**

- **Live Website:** https://paperbuckets.vercel.app/
- **GitHub Repository:** https://github.com/nhkarthikeyasingh-glitch/paperbuckets

---

## Main Objective — What PaperBuckets Is For

When researching any topic (such as *battery cooling*, *solar cars*, *object detection*, or *medical image classification*), students, researchers, and developers usually waste hours jumping across dozens of browser tabs, duplicate search results, and confusing paper listings.

**PaperBuckets solves that in one free workspace.** Its main objectives are:

1. **Discover real papers from multiple open sources at once** — Searches **OpenAlex**, **arXiv**, **Crossref**, **Semantic Scholar**, **Europe PMC**, and **DOAJ** in parallel, removes duplicates, and preserves honest source metadata (no fake citations or invented papers).
2. **Fetch any specific paper directly in-app** — Paste a **DOI**, **arXiv ID/URL**, **PubMed ID**, **OpenAlex ID**, or public article **URL** to pull its full metadata and open-access PDF link right inside PaperBuckets.
3. **Organize literature by actual research approach ("Buckets")** — Automatically groups papers into clear sub-approach categories based on their titles and abstracts (for example: *Liquid & Immersion Cooling*, *Phase Change Materials*, *Air Cooling*, *Heat Pipes*, plus an honest *Other / Unclassified* fallback).
4. **Save reading time with three paper options** — Every paper lets you:
   - **View Paper on Web:** Open the official publisher/DOI/arXiv link in a new tab.
   - **View Paper In-App:** Inspect full metadata, citations, and open-access PDFs via an SSRF-safe proxy inside the app.
   - **Show Summary:** Read a grounded, structured **14-section explanation** (background, problem, methodology, tools, dataset, results, limitations, future scope, takeaway) that clearly states whether it came from abstract text or AI.
5. **Discover matching ML & engineering datasets** — Search real repositories (**Hugging Face**, **OpenML**, **Zenodo**, **Figshare**, and **Harvard Dataverse**) in a dedicated Datasets module alongside research papers.
6. **Stay organized and accessible** — Compare papers side by side, export citations (BibTeX, APA, IEEE, MLA, RIS), save items into personal collections/notes, switch freely between **Dark Midnight Indigo** and **Crisp Light Lab** themes, and browse without mandatory registration.

---

PaperBuckets pairs a dual-theme (**Dark Midnight Indigo** & **Crisp Light Lab**) liquid glass UI with a roaming-atoms logo merge intro, compiler-inspired laser-scan buttons, live federated academic APIs, direct DOI/arXiv/PMID/OpenAlex/URL paper fetching, an SSRF-safe open-access PDF proxy, grounded 14-section paper summaries, citation export, side-by-side comparison, collections, reading notes, and real ML dataset discovery.

---

## Pages & Architecture

| Route | Purpose |
| :--- | :--- |
| `/` | Atmospheric research desk: roaming-atoms → **PaperBuckets** logo merge intro, dual-mode bar (**Search by topic** across 6 academic APIs inline, or **Fetch by DOI / arXiv / PMID / OpenAlex / URL** via `POST /api/paper/fetch`), dark/light theme toggle, approach segregation stage, 5-layer pipeline spine, dataset archives, and direct in-app reader/summary modals. |
| `/research` | Full research discovery workspace: **OpenAlex**, **arXiv**, **Crossref**, **Semantic Scholar**, **Europe PMC**, and **DOAJ** (+ optional Tavily/Brave) in parallel, live provider statuses, deduplication counts, dynamic multi-bucket segregation, publication timeline SVG chart, filters (source, author, year, open access), sorting, Load More, batch BibTeX export, and Google Scholar external launcher. |
| `/papers/[id]` | Shareable paper detail folio: complete metadata, affiliations, embedded open-access PDF viewer via `/api/paper/pdf`, cached 14-section summary, citation exporter (BibTeX, APA 7th, IEEE, MLA 9th, RIS), related literature, linked datasets, collection assignment, and private reading notes. |
| `/datasets` | Dedicated dataset discovery across **Hugging Face**, **OpenML**, **Zenodo**, **Figshare**, and **Harvard Dataverse**, with verified metadata separated cleanly from heuristic ML suitability guidance. |
| `/library` | Private authenticated workspace (`noindex`): Saved Papers, Saved Datasets, custom Collections, Reading Notes, and Search History. |
| `/about` | Methodology, why official APIs are used instead of blind scraping, grounded summary policy, and security design. |
| `/settings` | Live API/provider health summary (`/api/health` — 13 providers), server env status, account controls, and JSON workspace export. |

### Direct Paper Fetch & PDF Proxy APIs

- `POST /api/paper/fetch` — Accepts any DOI, arXiv ID/URL, PubMed ID, OpenAlex ID/URL, or public HTTP(S) paper URL. Resolves via **OpenAlex**, **Crossref**, **arXiv**, **Europe PMC**, **Semantic Scholar**, **Unpaywall** (DOI-to-PDF), or SSRF-safe page inspection, persists the paper to SQLite, and returns it ready for `/papers/[id]` or inline reading.
- `GET /api/paper/pdf?url=...&download=1` — SSRF-safe open-access PDF stream proxy (blocks private/loopback/link-local/CGNAT IPs, non-HTTP(S) protocols, >4 redirects, >10s timeouts, >25 MB payloads, and non-PDF content types).

---

## Honest Data & API Policy

- **No fabricated papers, datasets, or citation counts.** Papers from arXiv show `Citations N/A` because arXiv does not provide citation counts directly.
- **No blind web scraping.** Publisher firewalls, CAPTCHAs, paywalls, and rate limits make indiscriminate scraping brittle and improper. PaperBuckets uses sanctioned open APIs and links Google Scholar externally.
- **Source transparency on summaries.** Every 14-section explanation states whether it used `abstract` metadata or full text, and which engine produced it (`gemini`, `groq`, or the zero-cost `extractive` fallback).
- **SSRF protection.** External page inspection blocks localhost, private/link-local/CGNAT IPs, non-HTTP(S) protocols, excessive redirects (>3), timeouts (>4s), and oversized bodies (>512 KB).

---

## Tech Stack

- **Framework:** Next.js 15 (App Router), React 18, TypeScript, Tailwind CSS
- **Typography:** `Space Grotesk` (display), `Inter` (body/UI), `JetBrains Mono` (DOIs, IDs, telemetry) loaded via Google Fonts `<link>` in `src/app/layout.tsx`
- **UI & Motion:** Bundled WebGL2 `liquid-glass-ui` engine (`public/liquid-glass-ui/` with MIT `LICENSE`), dual dark/light CSS token system (`--pb-*`), custom roaming-atoms merge `<canvas>` (`AtomIntro.tsx`), ambient constellation canvas, `gsap` + `ScrollTrigger`, `framer-motion` — honoring `prefers-reduced-motion`
- **Database:** Built-in WAL-mode `node:sqlite` (`paperbuckets.db` locally; automatically switches to `/tmp/paperbuckets.db` on Vercel serverless); `prisma/schema.prisma` included for persistent PostgreSQL (Neon / Supabase) deployments
- **Validation & Security:** `zod`, `bcryptjs` hashing for passwords and 6-digit OTPs, HTTP-only cookies, OTP attempt cap (5) & 60s resend cooldown

---

## Local Setup

```bash
cd "Documents/project p/paperbuckets"
npm install
cp .env.example .env.local
npm run dev
```

Open **http://localhost:3000**.

Production build:

```bash
npm run build
npm start
```

---

## Environment Variables (`.env.example`)

All six core academic APIs, Unpaywall, and all five dataset APIs work **without** API keys. Optional keys unlock enhanced features:

- `RESEND_API_KEY` + `EMAIL_FROM` — Real inbox delivery for signup OTPs and password resets. *(Local development prints the OTP only to the server console and never exposes OTPs in production.)*
- `GEMINI_API_KEY` or `GROQ_API_KEY` — Optional AI clustering and richer 14-section summaries (falls back cleanly to free heuristic clustering and grounded extractive summaries).
- `TAVILY_API_KEY` or `BRAVE_SEARCH_API_KEY` — Optional general web discovery provider.
- `OPENALEX_MAILTO` — Polite pool email for faster OpenAlex/Crossref throughput.
- `SEMANTIC_SCHOLAR_API_KEY` — Optional dedicated Semantic Scholar rate limit.
- `DATABASE_URL` — PostgreSQL connection string for Prisma/Neon/Supabase deployments.
- `NEXT_PUBLIC_APP_URL` — Production canonical domain (used in `sitemap.xml`, metadata, and reset links).
- `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` — Token from Google Search Console (emitted only when set to a real value).

---

## SEO & Indexing

- Clean `<title>` templates, meta descriptions, canonical links, Open Graph & Twitter tags.
- `public/robots.txt` allows `/`, `/research`, `/datasets`, `/about` and disallows `/api/`, `/library`, `/settings`.
- Dynamic `/sitemap.xml` emits public routes and topic URLs based on `NEXT_PUBLIC_APP_URL`.

---

## Deployment (Vercel + GitHub)

1. Push this repository to GitHub (`main` branch).
2. Import `nhkarthikeyasingh-glitch/paperbuckets` in **Vercel → Add New → Project** (Framework: **Next.js**, Root Directory: `./`).
3. Add environment variables in Vercel Project Settings (at minimum `NEXT_PUBLIC_APP_URL` set to your `.vercel.app` URL and a strong random `AUTH_SECRET`).
4. Note on runtime persistence: PaperBuckets runs out-of-the-box on Vercel Node.js 22+ using ephemeral `/tmp/paperbuckets.db` for caching and API routes. For persistent user accounts, saved library items, and search history across serverless cold starts, connect a free PostgreSQL database (Neon or Supabase) via `DATABASE_URL` and run Prisma migrations against `prisma/schema.prisma`.

---

## Safety & Backup

Before the v2 transformation, a recoverable Git checkpoint was created:
- Tag: `pre-transformation-backup`
- Branch: `backup/pre-transformation`

No code has been pushed to GitHub or deployed externally.
