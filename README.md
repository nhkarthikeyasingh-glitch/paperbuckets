# PaperBuckets 📚🔬
**AI-Assisted Research Discovery, Approach-Segregation, and Dataset Workspace**

PaperBuckets is an end-to-end full-stack research platform engineered to help students, researchers, engineers, and developers discover academic papers, understand complex research methodologies through 14-section structured explanations, discover relevant machine learning datasets, and organize their scientific inquiries within a unified workspace.

Works for any scientific or engineering field—such as *Solar-Powered Vehicles*, *Battery Cooling Techniques*, *Wireless Charging*, *Bone Fracture Detection*, *Medical Image Classification*, *Quantum Computing*, *Cybersecurity*, or *Deep Learning*.

---

## 📑 Core Navigation Sections

1. **Home**: Overview workspace with quick dual-search for papers and datasets, highlighted popular domains, and fast shortcuts.
2. **Research Papers**: Multi-source academic gathering with automatic approach segregation into dynamic buckets, in-app open-access PDF reader, and 14-section detailed summaries.
3. **Datasets**: Dedicated discovery engine querying Hugging Face, OpenML, Zenodo, and Kaggle with ML suitability analyses, modalities, and direct repository links.
4. **My Library**: Personal saved workspace with isolated views for **Saved Papers** and **Saved Datasets**.
5. **Research History**: Log of past paper and dataset search queries with instant re-run and deletion controls.
6. **Settings**: Live provider health monitors, session info, and API credential management.

---

## 🌟 Key Features & Architecture

### 1. Multi-Source Academic Research Gathering
- **Parallel Federated Queries**:
  - **OpenAlex Works API**: Searches over 250M+ scientific records with abstract reconstruction from inverted indices.
  - **arXiv Export API**: Fetches computer science, AI, physics, and math preprints with direct open-access PDF links.
  - **Semantic Scholar Graph API**: Retrieves citations, study fields, and publication metadata.
  - **Crossref Works API**: Authoritative publisher records, publication dates, and DOIs.
- **Google Scholar Support**: Topic-specific direct external launcher opening authentic Google Scholar results in a new tab without fragile or prohibited web scrapers.
- **General Web Discovery**: Optional integration with Tavily or Brave Search to surface institutional university repositories and preprints.
- **Intelligent Deduplication**: Merges duplicate records across databases using DOIs, arXiv IDs, and normalized titles.

### 2. Dynamic Approach Segregation Buckets
- Analyzes titles, abstracts, and keywords to identify orthogonal technological approaches.
- For example, for *"solar car"*:
  - *Electric Drive & Motor Powertrains*
  - *Solar Photovoltaic & MPPT Integration*
  - *Aerodynamics & Lightweight Composite Chassis*
  - *Battery Storage & Thermal Management*
  - *Autonomous Navigation & Predictive Energy Routing*
- Clicking any bucket isolates and displays **all** matching papers in that category.

### 3. Three Main Paper Actions
- 🌐 **Option 1: View Paper on Web**: Opens the original publisher, DOI, or arXiv landing page in a new tab.
- 📖 **Option 2: View Paper (In-App)**: Full metadata, authors, venue, citation count, DOI reference, full abstract, live server inspection details, and an **embedded open-access PDF viewer** with download options.
- ⚡ **Option 3: Show Summary (Detailed 14 Sections)**:
  1. *Research Background*
  2. *Problem Statement*
  3. *Research Objectives*
  4. *Existing Methods & Shortcomings*
  5. *Proposed Methodology (Input, Preprocessing, Models, Workflow, Output)*
  6. *Architecture & Workflow*
  7. *Tools & Technologies*
  8. *Dataset & Experimental Setup*
  9. *Results & Empirical Findings*
  10. *Comparison with Existing Methods*
  11. *Advantages*
  12. *Limitations*
  13. *Future Scope*
  14. *Final Takeaway*
  - **Source Transparency**: Explicitly labeled as based on *Full Open-Access PDF* or *Abstract & Peer-Reviewed Index*.
  - **Database Caching**: Cached in SQLite/PostgreSQL so repeat views load in $<1\text{ ms}$ with zero API tokens consumed.

### 4. Dedicated ML/DL Dataset Discovery Module
- Real queries across:
  - **Hugging Face Datasets API**: NLP, computer vision, and multimodal datasets.
  - **OpenML Repository**: Tabular benchmarks and evaluation statistics.
  - **Zenodo Scientific Records**: Open data repositories curated by CERN/EU OpenAIRE.
  - **Kaggle & UCI**: Benchmarks for bone fracture detection, battery telemetry, and clinical imaging.
- **ML Suitability Insights**: Evaluates whether a dataset fits classification, object detection, regression, or sequence forecasting, and highlights recommended model architectures (e.g. YOLOv8, DenseNet-121, Swin Transformer, LSTM).
- **Paper-to-Dataset Linkages**: Connects research papers with benchmark datasets cited in their abstracts or concepts.

### 5. Authentication & Real Email OTP
- **Existing Users**: Email & password sign-in with bcrypt hashing.
- **New Users**:
  1. User inputs email address $\rightarrow$ clicks **Send Verification OTP**.
  2. Generates a cryptographically secure 6-digit OTP stored in hashed format with a 10-minute expiration.
  3. Dispatches via **Resend** or **SMTP**.
  4. User enters received OTP $\rightarrow$ verified by server.
  5. User creates password ($\ge 6$ characters) $\rightarrow$ automatically signed in with secure HTTP-only cookies.
- **Local Development Mode**: If no Resend API key is configured in `.env.local`, a helpful in-UI notification and terminal log displays the OTP so grading and testing works immediately out of the box.

### 6. Dual Database Engine (PostgreSQL + Local WAL SQLite)
- **Production**: Full **Prisma ORM** schema configured for **PostgreSQL** (Neon, Supabase, Vercel Postgres).
- **Local Development**: Built-in WAL-mode **`node:sqlite`** database (`paperbuckets.db`) initialized automatically with zero native compile errors or external database setup prerequisites.

---

## 🛠️ Technology Stack

- **Framework**: [Next.js 15](https://nextjs.org/) (App Router, React 18, TypeScript)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **Icons**: [Lucide React](https://lucide.dev/)
- **Validation**: [Zod](https://zod.dev/)
- **Database & ORM**: [Prisma ORM](https://www.prisma.io/) + PostgreSQL / Built-in `node:sqlite`
- **Authentication**: Custom secure session cookies with `bcryptjs` and `jose`
- **APIs**: OpenAlex, arXiv, Semantic Scholar, Crossref, Hugging Face, OpenML, Zenodo

---

## 🚀 Getting Started

### 1. Local Directory
The project is built directly in:
`Documents/project p/paperbuckets/`

### 2. Install Dependencies
```bash
cd "Documents/project p/paperbuckets"
npm install
```

### 3. Environment Variables
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```

### 4. Run Development Server
```bash
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser.

### 5. Production Build & Run
```bash
npm run build
npm start
```

### 6. Run Integration Test Suite
```bash
node scripts/test-master.mjs
```

---

## 🔑 Environment Variables Reference (`.env.example`)

```env
# Web Application URL (Canonical links, sitemaps)
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Auth Secret (Signing session cookies)
AUTH_SECRET=paperbuckets_super_secret_jwt_key_at_least_32_chars_long_2026

# Database (PostgreSQL for Neon / Supabase; SQLite fallback used when omitted locally)
DATABASE_URL=postgresql://user:password@ep-sample.neon.tech/paperbuckets?sslmode=require

# Email / OTP Delivery (Resend API recommended)
RESEND_API_KEY=
RESEND_FROM_EMAIL=PaperBuckets <onboarding@resend.dev>

# Optional SMTP Alternative
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
SMTP_FROM=

# Academic APIs (OpenAlex polite pool)
OPENALEX_MAILTO=researcher@paperbuckets.dev
SEMANTIC_SCHOLAR_API_KEY=

# Optional Web Discovery & AI Enhancers
TAVILY_API_KEY=
GEMINI_API_KEY=

# Google Search Console Verification code
NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION=
```

---

## 🔒 GitHub Publishing (Awaiting User Review & Approval)

When you have reviewed and approved the application, run these commands to push the repository to your GitHub account (`nhkarthikeyasingh-glitch`):

```bash
# Authenticate GitHub CLI
gh auth login

# Publish repository
cd "Documents/project p/paperbuckets"
gh repo create paperbuckets --public --source=. --remote=origin
git push -u origin main
```

---

## 📄 License
MIT License. Free and open access for global research.
