import React from "react";
import Link from "next/link";
import { BrandMark } from "./SiteHeader";

export default function SiteFooter() {
  return (
    <footer className="border-t border-ink bg-obsidian text-paper">
      <div className="mx-auto max-w-editorial px-4 py-14 sm:px-6 lg:px-10 lg:py-20">
        <div className="grid grid-cols-1 gap-12 border-b border-[#2d312e] pb-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="flex items-center gap-3 text-paper">
              <BrandMark className="h-8 w-8" />
              <span className="font-display text-3xl tracking-tight">
                Paper<span className="italic text-[#e06a4b]">Buckets</span>
              </span>
            </div>
            <p className="mt-5 max-w-md text-sm leading-relaxed text-paper/70">
              An open scientific discovery folio that federates peer-reviewed indexes, separates
              literature into dynamic sub-approach buckets, and links research directly to real
              machine learning datasets.
            </p>
            <p className="meta-label mt-6 text-[#9ea39b]">
              Free public access · No mandatory paid APIs · No paywall bypassing
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7">
            <div>
              <h3 className="meta-label mb-4 text-[#e06a4b]">Workspace</h3>
              <ul className="space-y-2.5 text-sm text-paper/75">
                <li><Link href="/research" className="hover:text-paper transition">Research Papers</Link></li>
                <li><Link href="/datasets" className="hover:text-paper transition">Dataset Discovery</Link></li>
                <li><Link href="/library" className="hover:text-paper transition">My Library</Link></li>
                <li><Link href="/about" className="hover:text-paper transition">About &amp; Method</Link></li>
                <li><Link href="/settings" className="hover:text-paper transition">API Status</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="meta-label mb-4 text-[#e06a4b]">Paper Indices</h3>
              <ul className="space-y-2.5 font-mono text-xs text-paper/70">
                <li>OpenAlex Works</li>
                <li>arXiv Export API</li>
                <li>Semantic Scholar</li>
                <li>Crossref DOI Graph</li>
                <li>Google Scholar (Link)</li>
              </ul>
            </div>

            <div>
              <h3 className="meta-label mb-4 text-[#e06a4b]">Data Archives</h3>
              <ul className="space-y-2.5 font-mono text-xs text-paper/70">
                <li>Hugging Face Datasets</li>
                <li>OpenML Benchmarks</li>
                <li>Zenodo Records</li>
                <li>Figshare Public API</li>
                <li>Harvard Dataverse</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-start justify-between gap-4 pt-8 text-xs text-paper/55 sm:flex-row sm:items-center">
          <p className="font-mono">© {new Date().getFullYear()} PaperBuckets. Built for open scientific inquiry.</p>
          <div className="flex flex-wrap items-center gap-5 font-mono">
            <a href="/sitemap.xml" className="hover:text-paper transition">sitemap.xml</a>
            <a href="/robots.txt" className="hover:text-paper transition">robots.txt</a>
            <Link href="/about#transparency" className="hover:text-paper transition">Data Policy</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
