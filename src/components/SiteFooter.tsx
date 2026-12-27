import React from "react";
import Link from "next/link";
import { BrandMark } from "./SiteHeader";

export default function SiteFooter() {
  return (
    <footer className="relative overflow-hidden border-t border-rule bg-ledger text-ink">
      {/* Subtle sinusoidal wave lines inspired by precision simulation grids */}
      <svg
        viewBox="0 0 1440 80"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none h-14 w-full opacity-40"
      >
        <path
          d="M0,40 C240,8 480,72 720,40 C960,8 1200,72 1440,40"
          fill="none"
          stroke="var(--accent)"
          strokeWidth="1"
        />
        <path
          d="M0,48 C240,76 480,14 720,48 C960,76 1200,14 1440,48"
          fill="none"
          stroke="var(--mint)"
          strokeWidth="0.9"
          strokeOpacity="0.65"
        />
      </svg>

      <div className="mx-auto max-w-editorial px-4 pb-12 pt-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 gap-10 border-b border-rule pb-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="flex items-center gap-2.5 text-ink">
              <BrandMark className="h-6 w-6" />
              <span className="font-display text-lg font-bold tracking-[-0.03em]">PaperBuckets</span>
            </div>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-ink-muted">
              Free research paper search, direct DOI/arXiv/PubMed fetching, approach-based
              bucketing, open-access PDF reading, and ML dataset discovery in one workspace.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7">
            <div>
              <h3 className="mb-3 font-mono text-[11px] uppercase tracking-wider text-ink-muted">Pages</h3>
              <ul className="space-y-2 text-sm text-ink-muted">
                <li><Link href="/research" className="transition hover:text-ink">Research Papers</Link></li>
                <li><Link href="/datasets" className="transition hover:text-ink">Datasets</Link></li>
                <li><Link href="/library" className="transition hover:text-ink">My Library</Link></li>
                <li><Link href="/about" className="transition hover:text-ink">About</Link></li>
                <li><Link href="/settings" className="transition hover:text-ink">API Status</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="mb-3 font-mono text-[11px] uppercase tracking-wider text-ink-muted">Paper APIs</h3>
              <ul className="space-y-2 font-mono text-xs text-ink-muted">
                <li>OpenAlex</li>
                <li>arXiv</li>
                <li>Crossref</li>
                <li>Semantic Scholar</li>
                <li>Europe PMC</li>
                <li>DOAJ · Unpaywall</li>
              </ul>
            </div>

            <div>
              <h3 className="mb-3 font-mono text-[11px] uppercase tracking-wider text-ink-muted">Dataset APIs</h3>
              <ul className="space-y-2 font-mono text-xs text-ink-muted">
                <li>Hugging Face</li>
                <li>OpenML</li>
                <li>Zenodo</li>
                <li>Figshare</li>
                <li>Harvard Dataverse</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-start justify-between gap-4 pt-6 text-xs text-ink-muted sm:flex-row sm:items-center">
          <p className="font-mono">© {new Date().getFullYear()} PaperBuckets</p>
          <div className="flex flex-wrap items-center gap-5 font-mono">
            <a href="/sitemap.xml" className="transition hover:text-ink">sitemap.xml</a>
            <a href="/robots.txt" className="transition hover:text-ink">robots.txt</a>
            <Link href="/about#transparency" className="transition hover:text-ink">Data policy</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
