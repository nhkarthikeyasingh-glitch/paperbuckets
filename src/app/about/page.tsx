import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";

export const metadata: Metadata = {
  title: "About & Methodology",
  description:
    "How PaperBuckets federates OpenAlex, arXiv, Semantic Scholar, Crossref, and open dataset archives without scraping paywalls or fabricating citations.",
};

export default function AboutPage() {
  return (
    <div className="bg-paper text-ink">
      <section className="border-b border-ink bg-[#ede8dd]/75">
        <div className="mx-auto max-w-editorial px-4 py-14 sm:px-6 lg:px-10 lg:py-20">
          <span className="meta-label text-vermilion">Methodology &amp; Transparency</span>
          <h1 className="display-hero mt-3 max-w-4xl">
            Built to be <em className="italic">honest</em> about every source.
          </h1>
          <p className="measure mt-6 text-base leading-relaxed text-ink-muted">
            PaperBuckets is a free scientific discovery workspace created so students, engineers,
            and researchers can map any topic into distinct sub-approaches without paying for
            expensive databases or wading through opaque AI summaries.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-editorial divide-y divide-rule px-4 py-12 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 gap-6 py-10 md:grid-cols-12">
          <div className="md:col-span-4">
            <span className="meta-label text-vermilion">01 · Why Official APIs</span>
            <h2 className="display-sub mt-2">No blind web scraping.</h2>
          </div>
          <div className="measure space-y-3 text-sm leading-relaxed text-ink-muted md:col-span-8">
            <p>
              Academic publishers protect their HTML pages with anti-bot firewalls, CAPTCHAs,
              paywalls, and rate limits. Blindly scraping publisher websites is brittle, slow, and
              often violates terms of service.
            </p>
            <p>
              Instead, PaperBuckets sends parallel server-side requests to sanctioned open APIs:
              <strong className="text-ink"> OpenAlex</strong>, <strong className="text-ink">arXiv</strong>,{" "}
              <strong className="text-ink">Semantic Scholar</strong>, and{" "}
              <strong className="text-ink">Crossref</strong> for papers; plus{" "}
              <strong className="text-ink">Hugging Face</strong>,{" "}
              <strong className="text-ink">OpenML</strong>, <strong className="text-ink">Zenodo</strong>,{" "}
              <strong className="text-ink">Figshare</strong>, and{" "}
              <strong className="text-ink">Harvard Dataverse</strong> for datasets. Google Scholar
              is linked externally because it offers no public search API.
            </p>
          </div>
        </div>

        <div id="summaries" className="grid grid-cols-1 gap-6 py-10 md:grid-cols-12">
          <div className="md:col-span-4">
            <span className="meta-label text-teal">02 · Grounded Explanations</span>
            <h2 className="display-sub mt-2">Zero invented metrics.</h2>
          </div>
          <div className="measure space-y-3 text-sm leading-relaxed text-ink-muted md:col-span-8">
            <p>
              Every 14-section summary explicitly displays both its <strong className="text-ink">source scope</strong>{" "}
              (abstract/metadata vs. full text) and its <strong className="text-ink">engine</strong>{" "}
              (Google Gemini, Groq, or PaperBuckets&apos; built-in zero-cost extractive engine).
            </p>
            <p>
              If a detail such as dataset size, hyperparameter settings, or ablation tables is not
              present in the indexed abstract, PaperBuckets says so plainly instead of hallucinating
              numbers. Summaries are cached in SQLite for instant repeat views.
            </p>
          </div>
        </div>

        <div id="transparency" className="grid grid-cols-1 gap-6 py-10 md:grid-cols-12">
          <div className="md:col-span-4">
            <span className="meta-label text-cobalt">03 · Security &amp; Privacy</span>
            <h2 className="display-sub mt-2">Safe defaults everywhere.</h2>
          </div>
          <div className="measure space-y-3 text-sm leading-relaxed text-ink-muted md:col-span-8">
            <p>
              All external URL inspections pass strict SSRF checks blocking localhost, private IP
              ranges, unsupported protocols, oversized payloads (512 KB cap), and unsafe redirect
              chains. Passwords and 6-digit OTP verification codes are hashed with bcrypt, and
              saved libraries, collections, and notes are strictly isolated per authenticated user.
            </p>
            <p>
              Production OTP inbox delivery uses Resend via server-side environment variables
              (<code className="bg-ledger px-1 font-mono text-xs text-ink">RESEND_API_KEY</code> and{" "}
              <code className="bg-ledger px-1 font-mono text-xs text-ink">EMAIL_FROM</code>).
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 py-12">
          <h2 className="font-display text-3xl">Ready to inspect live literature?</h2>
          <div className="flex gap-3">
            <Link
              href="/research"
              className="btn-wipe inline-flex items-center gap-2 border border-ink bg-ink px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-paper transition"
            >
              Search Papers <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/settings"
              className="border border-ink bg-plate px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-ink"
            >
              Check Live API Status
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
