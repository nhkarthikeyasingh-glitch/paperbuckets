import React from "react";
import Link from "next/link";
import { BrandMark } from "./SiteHeader";

export default function SiteFooter() {
  return (
    <footer className="border-t border-ink bg-[#0A0A0A] text-white">
      <div className="mx-auto max-w-editorial px-4 py-14 sm:px-6 lg:px-10 lg:py-16">
        <div className="grid grid-cols-1 gap-10 border-b border-white/15 pb-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="flex items-center gap-2.5 text-white">
              <BrandMark className="h-6 w-6" />
              <span className="text-lg font-bold tracking-[-0.03em]">PaperBuckets</span>
            </div>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-white/70">
              Free research paper search, direct DOI/arXiv/PubMed fetching, approach-based
              bucketing, open-access PDF reading, and ML dataset discovery in one workspace.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7">
            <div>
              <h3 className="mb-3 text-xs font-semibold text-white">Pages</h3>
              <ul className="space-y-2 text-sm text-white/65">
                <li><Link href="/research" className="hover:text-white transition">Research Papers</Link></li>
                <li><Link href="/datasets" className="hover:text-white transition">Datasets</Link></li>
                <li><Link href="/library" className="hover:text-white transition">My Library</Link></li>
                <li><Link href="/about" className="hover:text-white transition">About</Link></li>
                <li><Link href="/settings" className="hover:text-white transition">API Status</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="mb-3 text-xs font-semibold text-white">Paper APIs</h3>
              <ul className="space-y-2 font-mono text-xs text-white/65">
                <li>OpenAlex</li>
                <li>arXiv</li>
                <li>Crossref</li>
                <li>Semantic Scholar</li>
                <li>Europe PMC</li>
                <li>DOAJ · Unpaywall</li>
              </ul>
            </div>

            <div>
              <h3 className="mb-3 text-xs font-semibold text-white">Dataset APIs</h3>
              <ul className="space-y-2 font-mono text-xs text-white/65">
                <li>Hugging Face</li>
                <li>OpenML</li>
                <li>Zenodo</li>
                <li>Figshare</li>
                <li>Harvard Dataverse</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-start justify-between gap-4 pt-6 text-xs text-white/55 sm:flex-row sm:items-center">
          <p className="font-mono">© {new Date().getFullYear()} PaperBuckets</p>
          <div className="flex flex-wrap items-center gap-5 font-mono">
            <a href="/sitemap.xml" className="hover:text-white transition">sitemap.xml</a>
            <a href="/robots.txt" className="hover:text-white transition">robots.txt</a>
            <Link href="/about#transparency" className="hover:text-white transition">Data policy</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
