# PaperBuckets 📚🚀
**Deep-Research Discovery, Approach-Segregation, and Paper Reading Web Platform**

PaperBuckets is a free, full-stack scientific research application designed for students, researchers, engineers, and curious minds. Given any research topic (e.g., *"solar car"*, *"battery cooling"*, *"wireless charging"*, or any scientific field), PaperBuckets gathers related literature across open academic databases, automatically segregates papers into clear **sub-approach categories**, and provides an interactive reading workspace with 3 distinct inspection options.

---

## 🌟 Key Features

1. **Multi-Source Academic Gathering**:
   - Simultaneously queries open, federated academic databases:
     - **OpenAlex** (over 250M works with citation counts and inverted abstracts)
     - **arXiv** (preprints, direct open-access PDFs, and author metadata)
     - **Semantic Scholar** (citation intelligence and study fields)
     - **Crossref** (authoritative DOIs, publication years, and publisher records)
   - Intelligent deduplication engine based on DOIs, arXiv IDs, and normalized titles.

2. **Automatic Approach Segregation**:
   - Dissects any query into distinct technological sub-approaches.
   - For example, for *"solar car"*:
     - *Electric Drive & Motor Powertrains*
     - *Solar Photovoltaic & MPPT Integration*
     - *Aerodynamics & Lightweight Composite Chassis*
     - *Battery Storage & Thermal Management*
     - *Autonomous Navigation & Predictive Energy Routing*
   - Clicking any category isolates and displays **all** matching research papers in that bucket.

3. **3 Interactive Options for Every Paper**:
   - 🌐 **Option 1: View Paper on Web**: Opens the original publisher, DOI, or arXiv landing page in a new browser tab.
   - 📖 **Option 2: View Paper (In-App)**: Opens a focused reader panel inside PaperBuckets showing full metadata, author listings, year, journal/venue, citation count, DOI links, full abstract, live server inspection details, and an **embedded open-access PDF viewer** with full-screen and download capabilities.
   - ⚡ **Option 3: Show Summary**: Displays a clean, structured 3-part synthesis:
     - **Core Problem & Bottleneck**
     - **Approach & Method Applied**
     - **Key Findings & Empirical Takeaways**
     - Backed by SQLite database caching so repeat views load in under 1 millisecond with zero API tokens consumed.

4. **Authentication Flow (Email + OTP + Password)**:
   - **Existing Users**: Sign in with email and password.
   - **New Users**:
     1. Enter email and click **Send OTP**.
     2. Generates a secure 6-digit OTP stored in hashed format with a 10-minute expiration.
     3. Dispatches via email (Resend / SMTP) or displays via the built-in **Local Dev Helper** banner so testing works instantly without requiring external email credentials.
     4. Verifies the OTP and lets the user create a password.
     5. Automatically logs the user in with secure HTTP-only session cookies.
   - **Personal Research Library**: Saved papers organized by approach category, and personal search history.

5. **SEO & Search Engine Optimization**:
   - `<title>` containing "PaperBuckets"
   - Natural `<meta name="description">` mentioning PaperBuckets
   - Full `<meta name="robots" content="index, follow">`
   - Open Graph (`og:title`, `og:description`, `og:type`) and Twitter Cards
   - Canonical link tag
   - Google Search Console verification placeholder in `<head>`
   - `public/robots.txt` allowing crawler indexing and pointing to the sitemap
   - Dynamic `/sitemap.xml` route indexing popular research topics.

---

## 🔍 Why Federated Academic APIs Instead of Blind Web Scraping?

PaperBuckets intentionally queries federated scientific APIs (OpenAlex, arXiv, Semantic Scholar, Crossref) rather than blindly scraping every website across the web. Here is why:

1. **Anti-Bot Defenses & Cloudflare Challenges**: Scientific publishers (Elsevier, IEEE, Springer, Nature) protect their web servers with advanced Cloudflare, PerimeterX, and CAPTCHA mechanisms. Automated HTML scraping scripts get blocked within seconds.
2. **Paywalls and Fragmented HTML DOMs**: Every publisher website formats HTML markup differently, and most change class names frequently. Scraping raw HTML yields broken, incomplete data.
3. **Legal Compliance and Terms of Service**: Scraping paywalled literature violates publisher terms. In contrast, querying OpenAlex, arXiv, and Crossref is 100% compliant, legal, and free for public academic discovery.
4. **Authoritative DOIs and Direct Open-Access PDFs**: Federated APIs return permanent identifiers (DOIs) and verified open-access PDF links, ensuring users get authentic papers every time.

---

## 🛠️ Tech Stack

- **Framework**: [Next.js 15](https://nextjs.org/) (App Router, React 18, TypeScript)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/) with custom slate/blue research palette
- **Icons**: [Lucide React](https://lucide.dev/)
- **Database**: Native `node:sqlite` (Node.js built-in SQLite engine — 0 compilation issues, ultra-fast WAL mode)
- **Authentication**: `bcryptjs` for OTP & password hashing, secure HTTP-only cookies
- **APIs**: OpenAlex API, arXiv Export API, Semantic Scholar API, Crossref API

---

## 🚀 Getting Started

### 1. Prerequisites
- Node.js 22+ (tested on Node v24)
- npm or pnpm

### 2. Installation
```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/paperbuckets.git
cd paperbuckets

# Install dependencies
npm install
```

### 3. Environment Configuration
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```

Key environment variables:
- `NEXT_PUBLIC_APP_URL`: Your web app URL (default: `http://localhost:3000`).
- `AUTH_SECRET`: Secret key for session encryption.
- `RESEND_API_KEY`: *(Optional)* For sending OTP emails via Resend. If not configured, PaperBuckets runs in development mode and provides an instant in-UI helper code for testing.
- `OPENALEX_MAILTO`: *(Optional)* Your email to access OpenAlex's polite API pool.
- `GEMINI_API_KEY`: *(Optional)* If you wish to use Gemini for enhanced summaries. If omitted, PaperBuckets' built-in zero-cost extractive NLP summarizer is used automatically.
- `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`: *(Optional)* Verification code for Google Search Console.

### 4. Running the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 5. Running Production Build
```bash
npm run build
npm run start
```

---

## 📂 Project Structure

```
paperbuckets/
├── public/
│   ├── robots.txt              # Crawler permissions & sitemap reference
│   └── favicon.ico
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth/           # OTP, Signup, Login, Me, Logout endpoints
│   │   │   ├── paper/          # In-app summary & link inspector endpoints
│   │   │   ├── search/         # Parallel academic search & segregation
│   │   │   └── user/           # Saved papers & search history
│   │   ├── globals.css         # Dark research theme & scrollbar styles
│   │   ├── layout.tsx          # SEO metadata, Open Graph, GSC verification
│   │   ├── page.tsx            # Main research discovery workspace
│   │   └── sitemap.ts          # Dynamic sitemap.xml generator
│   ├── components/
│   │   ├── AuthModal.tsx       # Email + OTP + Password signup & login modal
│   │   ├── BucketTabs.tsx      # Sub-approach category selector & counts
│   │   ├── InAppReaderModal.tsx# In-app reader with open-access PDF viewer
│   │   ├── Navbar.tsx          # Branding, auth controls, saved drawer trigger
│   │   ├── PaperCard.tsx       # Research card with the 3 paper actions
│   │   ├── SavedModal.tsx      # Personal research library & search history
│   │   └── SummaryModal.tsx    # 3-part structured summary with DB caching
│   └── lib/
│       ├── academic-api.ts     # OpenAlex, arXiv, Semantic Scholar, Crossref
│       ├── auth.ts             # Password/OTP hashing and session management
│       ├── db.ts               # Node.js built-in SQLite database & schema
│       ├── page-inspector.ts   # Safe page inspection & meta extractor
│       ├── segregation.ts      # Sub-approach dynamic clustering algorithm
│       ├── summarizer.ts       # Structured 3-point summarizer & DB cache
│       └── types.ts            # TypeScript interfaces
├── .env.example
├── .gitignore
├── next.config.ts
├── package.json
├── tailwind.config.ts
└── tsconfig.json
```

---

## 🔗 Step-by-Step: Connecting to GitHub & Publishing (When You're Ready)

As requested, this project is **prepared locally** and **NOT** pushed to GitHub yet. When you have reviewed and approved the application, follow these simple steps to link and push it to your GitHub account:

### Step A: Authenticate with GitHub CLI
Run this command in your terminal:
```bash
gh auth login
```
Follow the interactive prompt:
1. Select **GitHub.com**
2. Select **HTTPS**
3. Choose **Login with a web browser** or paste your **Personal Access Token**
4. Copy the one-time code and confirm in your browser.

### Step B: Verify Connection
```bash
gh auth status
```

### Step C: Create the GitHub Repository and Push
```bash
cd c:\Users\Karthikeya\OneDrive\Documents\MATLAB\paperbuckets

# Create a new repository on your GitHub account (public or private)
gh repo create PaperBuckets --public --source=. --remote=origin

# Push to your GitHub repository
git push -u origin main
```

---

## 📄 License
MIT License. Free for anyone to access, use, and learn from.
