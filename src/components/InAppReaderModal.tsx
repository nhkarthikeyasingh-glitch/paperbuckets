"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  X,
  ExternalLink,
  Download,
  Sparkles,
  Bookmark,
  Check,
  FileText,
  Globe,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import type { PaperItem } from "@/lib/types";

interface InAppReaderModalProps {
  paper: PaperItem | null;
  onClose: () => void;
  onShowSummary: (paper: PaperItem) => void;
  onSavePaper: (paper: PaperItem) => void;
  isSaved: boolean;
}

export default function InAppReaderModal({
  paper,
  onClose,
  onShowSummary,
  onSavePaper,
  isSaved,
}: InAppReaderModalProps) {
  const [tab, setTab] = useState<"meta" | "pdf">("meta");
  const [inspecting, setInspecting] = useState(false);
  const [details, setDetails] = useState<any>(null);
  const [useProxy, setUseProxy] = useState(true);
  const [pdfLoading, setPdfLoading] = useState(true);

  useEffect(() => {
    setPdfLoading(true);
  }, [paper?.id, useProxy]);

  useEffect(() => {
    if (!paper) return;
    setTab(paper.pdfUrl ? "pdf" : "meta");
    setDetails(null);
    if (!paper.url) return;

    setInspecting(true);
    fetch("/api/paper/inspect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paperId: paper.id, url: paper.url }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setDetails(d))
      .catch(() => setDetails(null))
      .finally(() => setInspecting(false));
  }, [paper]);

  const pdfLink = paper?.pdfUrl || details?.detectedPdfUrl || null;

  return (
    <AnimatePresence>
      {paper && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0A0A]/75 p-2 backdrop-blur-[2px] sm:p-4"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`In-app reader for ${paper.title}`}
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 20, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="flex h-[92vh] w-full max-w-6xl flex-col border border-ink bg-paper text-ink shadow-2xl"
          >
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink bg-plate px-4 py-3 sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className="shrink-0 border px-2 py-0.5 font-mono text-[10px]"
                  style={{ borderColor: paper.categoryColor, color: paper.categoryColor }}
                >
                  {paper.category}
                </span>
                <h2 className="truncate font-display text-xl sm:text-2xl">{paper.title}</h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSavePaper(paper)}
                  className={`inline-flex items-center gap-1 border px-2.5 py-1.5 text-xs font-medium ${
                    isSaved
                      ? "border-teal bg-teal-soft text-teal"
                      : "border-rule text-ink hover:border-ink"
                  }`}
                >
                  {isSaved ? <Check className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
                  <span className="hidden sm:inline">{isSaved ? "Saved" : "Save"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const p = paper;
                    onClose();
                    onShowSummary(p);
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-vermilion/50 bg-vermilion-soft px-3 py-1.5 text-xs font-semibold text-vermilion hover:bg-vermilion hover:text-[var(--accent-contrast)]"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Summary</span>
                </button>
                <Link
                  href={`/papers/${encodeURIComponent(paper.id)}`}
                  onClick={onClose}
                  className="hidden border border-rule px-2.5 py-1.5 font-mono text-[11px] text-ink-muted hover:border-ink hover:text-ink lg:inline-flex"
                >
                  Full Folio →
                </Link>
                <a
                  href={paper.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 border border-ink bg-ink px-2.5 py-1.5 text-xs font-medium text-paper hover:bg-vermilion hover:border-vermilion"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Web</span>
                </a>
                <button
                  type="button"
                  onClick={onClose}
                  className="border border-rule p-1.5 text-ink-muted hover:border-ink hover:text-ink"
                  aria-label="Close reader"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-rule bg-ledger px-4 sm:px-6">
              <button
                type="button"
                onClick={() => setTab("meta")}
                className={`border-b-2 px-3 py-2.5 font-mono text-[11px] uppercase tracking-wider transition ${
                  tab === "meta"
                    ? "border-vermilion text-ink font-semibold"
                    : "border-transparent text-ink-muted hover:text-ink"
                }`}
              >
                Metadata &amp; Inspection
              </button>
              <button
                type="button"
                onClick={() => setTab("pdf")}
                className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2.5 font-mono text-[11px] uppercase tracking-wider transition ${
                  tab === "pdf"
                    ? "border-vermilion text-ink font-semibold"
                    : "border-transparent text-ink-muted hover:text-ink"
                }`}
              >
                <FileText className="h-3.5 w-3.5" />
                Open-Access PDF
                {pdfLink && <span className="bg-teal-soft px-1.5 py-0.5 text-[9px] text-teal">READY</span>}
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              {tab === "meta" ? (
                <div className="mx-auto max-w-4xl space-y-6">
                  <div className="border border-rule bg-plate p-6">
                    <h1 className="font-display text-2xl leading-tight sm:text-4xl">
                      {paper.title}
                    </h1>
                    <dl className="mt-5 grid grid-cols-1 gap-4 border-y border-rule py-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
                      <div>
                        <dt className="meta-label text-[10px] text-ink-muted">Authors</dt>
                        <dd className="mt-1 font-medium text-ink">{paper.authors.join(", ") || "Not listed"}</dd>
                      </div>
                      <div>
                        <dt className="meta-label text-[10px] text-ink-muted">Venue</dt>
                        <dd className="mt-1 italic text-ink">{paper.venue}</dd>
                      </div>
                      <div>
                        <dt className="meta-label text-[10px] text-ink-muted">Year · Citations</dt>
                        <dd className="mt-1 font-mono tabular-nums text-ink">
                          {paper.year ?? "n.d."} ·{" "}
                          {paper.citationCount !== null ? `${paper.citationCount} cites` : "N/A"}
                        </dd>
                      </div>
                      <div>
                        <dt className="meta-label text-[10px] text-ink-muted">DOI</dt>
                        <dd className="mt-1 font-mono text-ink">
                          {paper.doi ? (
                            <a
                              href={`https://doi.org/${paper.doi}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-cobalt underline underline-offset-4 break-all"
                            >
                              {paper.doi}
                            </a>
                          ) : (
                            "Unassigned"
                          )}
                        </dd>
                      </div>
                    </dl>

                    <div className="mt-5">
                      <h3 className="meta-label mb-2 text-ink-muted">Abstract</h3>
                      <p className="measure text-sm leading-relaxed text-ink">
                        {paper.abstract || "No abstract was returned by the source APIs."}
                      </p>
                    </div>
                  </div>

                  {/* SSRF-Safe Live Page Inspector */}
                  <div className="border border-rule bg-plate p-5">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="meta-label flex items-center gap-1.5 text-cobalt">
                        <Globe className="h-3.5 w-3.5" /> Safe Source Inspection
                      </span>
                      {inspecting && (
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-ink-muted">
                          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Checking…
                        </span>
                      )}
                    </div>
                    {details ? (
                      <div className="space-y-3 text-xs">
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                          <div className="border border-rule bg-ledger p-2.5">
                            <span className="meta-label block text-[9px] text-ink-muted">HTTP Status</span>
                            <span className="font-mono font-semibold text-ink">
                              {details.statusCode ? `HTTP ${details.statusCode}` : "Restricted / Timeout"}
                            </span>
                          </div>
                          <div className="border border-rule bg-ledger p-2.5">
                            <span className="meta-label block text-[9px] text-ink-muted">Page Title</span>
                            <span className="line-clamp-1 font-medium text-ink">{details.pageTitle}</span>
                          </div>
                          <div className="border border-rule bg-ledger p-2.5">
                            <span className="meta-label block text-[9px] text-ink-muted">Open-Access PDF</span>
                            <span className={`font-mono font-semibold ${pdfLink ? "text-teal" : "text-ink-muted"}`}>
                              {pdfLink ? "Detected" : "None exposed"}
                            </span>
                          </div>
                        </div>
                        <p className="text-ink-muted italic">{details.metaDescription}</p>
                        {details.note && <p className="font-mono text-[10px] text-ochre">{details.note}</p>}
                      </div>
                    ) : (
                      <p className="text-xs text-ink-muted">
                        Attempting SSRF-guarded inspection of the publisher metadata…
                      </p>
                    )}
                  </div>
                </div>
              ) : pdfLink ? (
                <div className="flex h-full flex-col border border-ink bg-plate">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rule bg-ledger px-4 py-2 text-xs">
                    <span className="meta-label text-teal">Open-Access PDF</span>
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setUseProxy((v) => !v)}
                        className="rounded-md border border-rule bg-plate px-2 py-0.5 font-mono text-[10px] text-ink hover:border-rule-strong"
                      >
                        {useProxy ? "Mode: In-app proxy" : "Mode: Direct embed"}
                      </button>
                      <a
                        href={`/api/paper/pdf?url=${encodeURIComponent(pdfLink)}&download=1`}
                        className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-ink hover:text-vermilion"
                      >
                        <Download className="h-3.5 w-3.5" /> Download
                      </a>
                      <a
                        href={pdfLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono text-[11px] text-cobalt hover:underline"
                      >
                        Original PDF ↗
                      </a>
                    </div>
                  </div>
                  <div className="relative flex flex-1 flex-col bg-paper">
                    {pdfLoading && (
                      <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-ledger text-center px-6">
                        <Loader2 className="h-5 w-5 animate-spin text-vermilion" />
                        <p className="font-mono text-xs text-ink">
                          Loading open-access PDF…
                        </p>
                        <p className="max-w-sm text-[11px] text-ink-muted">
                          Streaming via SSRF-safe proxy. If your browser blocks inline PDFs, use Download or Original PDF above.
                        </p>
                      </div>
                    )}
                    <iframe
                      key={`${paper.id}-${useProxy ? "proxy" : "direct"}`}
                      src={useProxy ? `/api/paper/pdf?url=${encodeURIComponent(pdfLink)}` : pdfLink}
                      title={paper.title}
                      onLoad={() => setPdfLoading(false)}
                      className="min-h-[520px] w-full flex-1 border-0 bg-paper"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-rule bg-ledger px-4 py-2 text-[11px] text-ink-muted">
                    <span>Inline preview depends on your browser&apos;s built-in PDF viewer.</span>
                    <div className="flex items-center gap-3">
                      <a
                        href={`/api/paper/pdf?url=${encodeURIComponent(pdfLink)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono text-ink underline underline-offset-4 hover:text-vermilion"
                      >
                        Open PDF tab ↗
                      </a>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mx-auto flex max-w-md flex-col items-center justify-center border border-dashed border-ink bg-plate p-10 text-center my-12">
                  <AlertTriangle className="mb-3 h-6 w-6 text-ochre" />
                  <h3 className="font-display text-2xl">No open-access PDF exposed</h3>
                  <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                    This publisher does not expose a public PDF URL through open indices. PaperBuckets
                    never bypasses paywalls—open the official source link below or read the abstract
                    and grounded explanation inside the app.
                  </p>
                  <a
                    href={paper.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-5 inline-flex items-center gap-1.5 border border-ink bg-ink px-4 py-2 text-xs font-semibold text-paper hover:bg-vermilion hover:border-vermilion"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> Open Original Paper
                  </a>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
