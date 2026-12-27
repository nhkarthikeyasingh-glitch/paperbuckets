"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  Search,
  Link2,
  ArrowRight,
  ArrowUpRight,
  FileText,
  Sparkles,
  ExternalLink,
  Loader2,
  AlertCircle,
  Bookmark,
  Check,
  Scale,
} from "lucide-react";
import type { PaperItem, SearchResponse } from "@/lib/types";
import { useApp } from "./AppProvider";
import InAppReaderModal from "./InAppReaderModal";
import SummaryModal from "./SummaryModal";

gsap.registerPlugin(ScrollTrigger);

const QUICK_TOPICS = [
  "object detection",
  "battery cooling",
  "solar car",
  "CRISPR gene editing",
  "wireless charging",
];

const DIRECT_EXAMPLES = [
  { label: "Attention Is All You Need (arXiv)", value: "1706.03762" },
  { label: "Deep Learning — Nature (DOI)", value: "10.1038/nature14539" },
  { label: "OpenAlex ID", value: "W2741809807" },
];

const PAPER_APIS = [
  { name: "OpenAlex", note: "250M+ scholarly works & citations" },
  { name: "arXiv", note: "CS, AI, physics & math preprints + PDFs" },
  { name: "Crossref", note: "Publisher DOIs & journal metadata" },
  { name: "Semantic Scholar", note: "Citation graph & paper links" },
  { name: "Europe PMC", note: "Biomedical papers & open-access PDFs" },
  { name: "DOAJ", note: "Directory of open-access journals" },
  { name: "Unpaywall", note: "DOI-to-PDF resolver for direct fetches" },
];

const DATASET_ARCHIVES = [
  { code: "HF", name: "Hugging Face Datasets", scope: "Vision, NLP, audio, multimodal", href: "/datasets?q=bone+fracture" },
  { code: "OM", name: "OpenML", scope: "Tabular ML benchmarks", href: "/datasets?q=diabetes" },
  { code: "ZN", name: "Zenodo", scope: "Scientific data records", href: "/datasets?q=battery" },
  { code: "FG", name: "Figshare", scope: "DOI-backed datasets", href: "/datasets?q=solar" },
  { code: "HD", name: "Harvard Dataverse", scope: "University research archives", href: "/datasets?q=climate" },
];

const SEGREGATION_EXAMPLES = [
  {
    id: "det",
    label: "Object Detection",
    query: "object detection",
    groups: [
      { name: "YOLO & Single-Stage", desc: "Real-time one-stage detectors optimized for throughput and edge deployment.", color: "#E4002B" },
      { name: "CNN & Two-Stage", desc: "Faster R-CNN, ResNet, and feature-pyramid convolutional backbones.", color: "#0A0A0A" },
      { name: "Transformer & DETR", desc: "Set-prediction and attention-based end-to-end detectors.", color: "#002FA7" },
      { name: "Hybrid & Fusion", desc: "Multi-modal RGB-LiDAR stacks, ensembles, and distilled pipelines.", color: "#15803D" },
    ],
  },
  {
    id: "cool",
    label: "Battery Cooling",
    query: "battery cooling",
    groups: [
      { name: "Liquid & Immersion", desc: "Cold plates, microchannels, nanofluids, and dielectric immersion.", color: "#002FA7" },
      { name: "Phase Change Materials", desc: "Latent-heat paraffin matrices and expanded-graphite composites.", color: "#E4002B" },
      { name: "Air & Ventilation", desc: "Forced convection ducts, spacing layouts, and finned sinks.", color: "#15803D" },
      { name: "Heat Pipes", desc: "Vapor chambers, thermosiphons, and two-phase spreaders.", color: "#0A0A0A" },
    ],
  },
  {
    id: "med",
    label: "Medical Imaging",
    query: "medical image classification",
    groups: [
      { name: "CNN Backbones", desc: "DenseNet, ResNet, EfficientNet, and U-Net diagnostic encoders.", color: "#15803D" },
      { name: "Vision Transformers", desc: "ViT, Swin, and hybrid attention architectures for MRI and CT.", color: "#002FA7" },
      { name: "Transfer Learning", desc: "Pretrained adaptation and self-supervised methods for scarce labels.", color: "#E4002B" },
      { name: "Ensemble & Multi-View", desc: "Multi-plane clinical fusion combining scans and metadata.", color: "#0A0A0A" },
    ],
  },
];

export default function LandingPageClient() {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const { savedPaperIds, comparePapers, toggleSavePaper, toggleComparePaper } = useApp();

  // Dual-mode live fetcher: "topic" or "direct" (DOI / arXiv / PMID / OpenAlex / URL)
  const [mode, setMode] = useState<"topic" | "direct">("topic");
  const [inputValue, setInputValue] = useState("");
  const [fetching, setFetching] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [topicResults, setTopicResults] = useState<SearchResponse | null>(null);
  const [directPaper, setDirectPaper] = useState<PaperItem | null>(null);
  const [selectedBucket, setSelectedBucket] = useState<string | null>(null);

  // Interactive preview tabs below hero
  const [exampleIdx, setExampleIdx] = useState(0);

  // In-app modals right from the landing page!
  const [readerPaper, setReaderPaper] = useState<PaperItem | null>(null);
  const [summaryPaper, setSummaryPaper] = useState<PaperItem | null>(null);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const ctx = gsap.context(() => {
      gsap.from(".sw-enter", {
        y: 16,
        duration: 0.6,
        stagger: 0.05,
        ease: "power3.out",
        clearProps: "transform",
      });

      gsap.utils.toArray<HTMLElement>(".sw-reveal").forEach((el) => {
        gsap.from(el, {
          y: 18,
          duration: 0.55,
          ease: "power3.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: el,
            start: "top 96%",
            once: true,
          },
        });
      });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  const runTopicFetch = async (raw: string) => {
    const q = raw.trim();
    if (!q) return;
    setMode("topic");
    setInputValue(q);
    setFetching(true);
    setFetchError(null);
    setDirectPaper(null);
    setSelectedBucket(null);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Search failed.");
      setTopicResults(json as SearchResponse);
    } catch (err: any) {
      setFetchError(err.message || "Could not fetch papers right now.");
    } finally {
      setFetching(false);
    }
  };

  const runDirectFetch = async (raw: string) => {
    const id = raw.trim();
    if (!id) return;
    setMode("direct");
    setInputValue(id);
    setFetching(true);
    setFetchError(null);
    setTopicResults(null);
    try {
      const res = await fetch("/api/paper/fetch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: id }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not resolve that paper identifier.");
      setDirectPaper(json.paper as PaperItem);
    } catch (err: any) {
      setFetchError(err.message || "Could not fetch that paper.");
    } finally {
      setFetching(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = inputValue.trim();
    if (!val) {
      if (mode === "topic") runTopicFetch("object detection");
      else runDirectFetch("1706.03762");
      return;
    }
    if (mode === "direct") runDirectFetch(val);
    else runTopicFetch(val);
  };

  const visibleTopicPapers = topicResults
    ? (selectedBucket
        ? topicResults.papers.filter((p) =>
            (p.categorySlugs?.length ? p.categorySlugs : [p.categorySlug]).includes(selectedBucket)
          )
        : topicResults.papers
      ).slice(0, 6)
    : [];

  const activeExample = SEGREGATION_EXAMPLES[exampleIdx];

  return (
    <div ref={rootRef} className="bg-white text-ink">
      {/* ==================== OPENING: PURE SWISS LIVE FETCH DESK ==================== */}
      <section className="border-b border-ink">
        <div className="mx-auto grid max-w-editorial grid-cols-1 lg:grid-cols-12">
          {/* Left: Primary Headline + Live Fetch Bar */}
          <div className="px-4 py-12 sm:px-6 md:py-14 lg:col-span-8 lg:border-r lg:border-rule lg:px-10 lg:py-16">
            <h1 className="display-hero sw-enter text-ink">
              Fetch, sort, and read any research paper here.
            </h1>

            <p className="sw-enter measure mt-6 text-[16px] leading-relaxed text-ink-muted sm:text-[18px]">
              Search six open academic APIs at once or paste any DOI, arXiv ID, PubMed ID, OpenAlex
              ID, or paper URL to pull its metadata, open-access PDF, and grounded summary right
              inside PaperBuckets.
            </p>

            {/* Dual-mode live fetcher */}
            <div className="sw-enter mt-9">
              <div className="inline-flex border border-b-0 border-ink bg-ledger">
                <button
                  type="button"
                  onClick={() => {
                    setMode("topic");
                    setFetchError(null);
                  }}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold transition ${
                    mode === "topic"
                      ? "bg-ink text-white"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  <Search className="h-3.5 w-3.5" />
                  Search by topic
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("direct");
                    setFetchError(null);
                  }}
                  className={`inline-flex items-center gap-2 border-l border-rule px-4 py-2.5 text-xs font-semibold transition ${
                    mode === "direct"
                      ? "bg-vermilion text-white"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  <Link2 className="h-3.5 w-3.5" />
                  Fetch by DOI / arXiv / URL
                </button>
              </div>

              <form
                onSubmit={handleSubmit}
                className="flex flex-col border border-ink bg-white sm:flex-row"
              >
                <label htmlFor="pb-live-fetch" className="sr-only">
                  {mode === "topic" ? "Search research topic" : "Enter DOI, arXiv ID, PubMed ID, OpenAlex ID, or URL"}
                </label>
                <input
                  id="pb-live-fetch"
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder={
                    mode === "topic"
                      ? "e.g. battery cooling, object detection, CRISPR..."
                      : "e.g. 1706.03762, 10.1038/nature14539, W2741809807, or URL"
                  }
                  className="flex-1 bg-transparent px-4 py-4 text-sm text-ink placeholder:text-ink-muted/70 focus:outline-none sm:text-[15px]"
                />
                <button
                  type="submit"
                  disabled={fetching}
                  className="btn-wipe inline-flex items-center justify-center gap-2 border-t border-ink bg-ink px-7 py-4 text-xs font-semibold text-white transition sm:border-l sm:border-t-0 disabled:opacity-60"
                >
                  {fetching ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" /> Fetching
                    </>
                  ) : mode === "topic" ? (
                    <>
                      Fetch papers <ArrowRight className="h-3.5 w-3.5" />
                    </>
                  ) : (
                    <>
                      Resolve paper <ArrowRight className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              </form>

              {/* Real example triggers */}
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
                <span className="font-medium text-ink-muted">
                  {mode === "topic" ? "Try a topic:" : "Try an ID:"}
                </span>
                {mode === "topic"
                  ? QUICK_TOPICS.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => runTopicFetch(t)}
                        className="link-ink font-mono text-[11.5px] text-ink hover:text-vermilion"
                      >
                        {t}
                      </button>
                    ))
                  : DIRECT_EXAMPLES.map((ex) => (
                      <button
                        key={ex.value}
                        type="button"
                        onClick={() => runDirectFetch(ex.value)}
                        className="link-ink font-mono text-[11.5px] text-ink hover:text-vermilion"
                      >
                        {ex.label}
                      </button>
                    ))}
              </div>
            </div>
          </div>

          {/* Right: Real Connected APIs Index */}
          <aside className="flex flex-col justify-between bg-ledger px-4 py-10 sm:px-6 lg:col-span-4 lg:px-8 lg:py-16">
            <div>
              <h2 className="text-xs font-semibold text-ink">Connected paper APIs</h2>
              <p className="mt-1 text-xs text-ink-muted">
                All work with zero paid keys. Optional keys raise rate limits.
              </p>

              <ul className="mt-5 divide-y divide-rule border-y border-rule">
                {PAPER_APIS.map((api) => (
                  <li key={api.name} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                    <span className="font-semibold text-ink">{api.name}</span>
                    <span className="text-right text-[11px] text-ink-muted">{api.note}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 pt-4">
              <Link
                href="/research"
                className="link-ink text-xs font-semibold text-ink hover:text-vermilion"
              >
                Full research workspace <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/settings"
                className="font-mono text-[11px] text-ink-muted hover:text-ink"
              >
                Live health ↗
              </Link>
            </div>
          </aside>
        </div>
      </section>

      {/* ==================== INLINE LIVE RESULTS DESK (Appears immediately when user fetches!) ==================== */}
      {(fetching || fetchError || directPaper || topicResults) && (
        <section className="border-b border-ink bg-ledger">
          <div className="mx-auto max-w-editorial px-4 py-10 sm:px-6 lg:px-10">
            {fetching && (
              <div className="flex items-center gap-3 border border-ink bg-white p-6 text-sm font-medium text-ink">
                <Loader2 className="h-4 w-4 animate-spin text-vermilion" />
                <span>
                  {mode === "direct"
                    ? `Resolving “${inputValue}” across Crossref, OpenAlex, arXiv, Unpaywall, and Europe PMC…`
                    : `Fetching “${inputValue}” from 6 academic APIs in parallel and clustering approaches…`}
                </span>
              </div>
            )}

            {!fetching && fetchError && (
              <div className="flex items-start gap-3 border border-vermilion bg-vermilion-soft p-5 text-sm text-[#7f0019]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-semibold">Could not fetch that item</p>
                  <p className="mt-1 text-xs">{fetchError}</p>
                </div>
              </div>
            )}

            {/* Direct single-paper result */}
            {!fetching && directPaper && (
              <div className="border border-ink bg-white p-6 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rule pb-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="bg-vermilion px-2 py-0.5 font-mono text-[10px] font-semibold text-white">
                      Fetched directly
                    </span>
                    {directPaper.sources.map((s) => (
                      <span key={s} className="border border-rule px-2 py-0.5 font-mono text-[10px] text-ink-muted">
                        {s}
                      </span>
                    ))}
                    {directPaper.pdfUrl && (
                      <span className="inline-flex items-center gap-1 border border-teal/40 bg-teal-soft px-2 py-0.5 font-mono text-[10px] text-teal">
                        <FileText className="h-3 w-3" /> Open-access PDF ready
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleSavePaper(directPaper)}
                    className={`inline-flex items-center gap-1.5 border px-2.5 py-1 text-xs font-medium ${
                      savedPaperIds.has(directPaper.id)
                        ? "border-teal bg-teal-soft text-teal"
                        : "border-rule text-ink hover:border-ink"
                    }`}
                  >
                    {savedPaperIds.has(directPaper.id) ? <Check className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
                    {savedPaperIds.has(directPaper.id) ? "Saved" : "Save"}
                  </button>
                </div>

                <h2 className="mt-5 text-2xl font-bold leading-tight tracking-tight text-ink sm:text-3xl">
                  {directPaper.title}
                </h2>
                <p className="mt-2 text-xs text-ink-muted">
                  {directPaper.authors.join(", ") || "Authors not listed"} ·{" "}
                  <span className="font-mono tabular-nums">{directPaper.year ?? "n.d."}</span> ·{" "}
                  {directPaper.venue}
                  {directPaper.citationCount !== null
                    ? ` · ${directPaper.citationCount.toLocaleString()} citations`
                    : ""}
                  {directPaper.doi ? ` · doi:${directPaper.doi}` : ""}
                </p>
                <p className="measure mt-4 text-sm leading-relaxed text-ink-muted">
                  {directPaper.abstract || "No abstract returned by the upstream API."}
                </p>

                <div className="mt-6 flex flex-wrap gap-2.5 border-t border-rule pt-5">
                  <button
                    type="button"
                    onClick={() => setReaderPaper(directPaper)}
                    className="btn-wipe inline-flex items-center gap-2 border border-ink bg-ink px-4 py-2.5 text-xs font-semibold text-white transition"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    {directPaper.pdfUrl ? "Read PDF in-app" : "Open in-app reader"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSummaryPaper(directPaper)}
                    className="inline-flex items-center gap-2 border border-vermilion bg-vermilion-soft px-4 py-2.5 text-xs font-semibold text-vermilion hover:bg-vermilion hover:text-white"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    14-section summary
                  </button>
                  <Link
                    href={`/papers/${encodeURIComponent(directPaper.id)}`}
                    className="inline-flex items-center gap-1.5 border border-ink bg-white px-4 py-2.5 text-xs font-semibold text-ink hover:bg-ledger"
                  >
                    Full paper page <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <a
                    href={directPaper.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 border border-rule bg-white px-4 py-2.5 text-xs font-medium text-ink hover:border-ink"
                  >
                    Original source <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            )}

            {/* Topic search results inline */}
            {!fetching && topicResults && (
              <div>
                <div className="mb-4 flex flex-wrap items-end justify-between gap-4 border-b border-ink pb-4">
                  <div>
                    <h2 className="text-2xl font-bold tracking-tight text-ink">
                      {topicResults.totalCount} papers for “{topicResults.query}”
                    </h2>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {topicResults.providerStatuses
                        .filter((ps) => ps.status !== "unconfigured")
                        .map((ps) => (
                          <span
                            key={ps.name}
                            className={`border px-2 py-0.5 font-mono text-[10px] ${
                              ps.status === "ok"
                                ? "border-teal/40 bg-teal-soft text-teal"
                                : "border-ochre/40 bg-[#fffbeb] text-ochre"
                            }`}
                          >
                            {ps.name}: {ps.status === "ok" ? ps.count : ps.status}
                          </span>
                        ))}
                    </div>
                  </div>
                  <Link
                    href={`/research?q=${encodeURIComponent(topicResults.query)}`}
                    className="btn-wipe inline-flex items-center gap-1.5 border border-ink bg-ink px-4 py-2 text-xs font-semibold text-white transition"
                  >
                    Open all {topicResults.totalCount} + filters <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {/* Wrapped bucket selector */}
                <div className="mb-5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedBucket(null)}
                    className={`border px-3 py-1.5 text-xs font-medium ${
                      selectedBucket === null
                        ? "border-ink bg-ink text-white"
                        : "border-rule bg-white text-ink hover:border-ink"
                    }`}
                  >
                    All ({topicResults.totalCount})
                  </button>
                  {topicResults.buckets.map((b) => (
                    <button
                      key={b.slug}
                      type="button"
                      onClick={() => setSelectedBucket(b.slug)}
                      className="border bg-white px-3 py-1.5 text-xs font-medium text-ink transition hover:border-ink"
                      style={{
                        borderColor: selectedBucket === b.slug ? b.color : undefined,
                        borderTopWidth: selectedBucket === b.slug ? 3 : 1,
                      }}
                    >
                      <span className="inline-flex items-center gap-2">
                        <span className="h-2 w-2" style={{ backgroundColor: b.color }} />
                        {b.title}
                        <span className="font-mono text-[10px] text-ink-muted tabular-nums">
                          {b.paperCount}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 border-l border-t border-rule bg-white md:grid-cols-2">
                  {visibleTopicPapers.map((p) => {
                    const saved = savedPaperIds.has(p.id);
                    const compared = comparePapers.some((c) => c.id === p.id);
                    return (
                      <article
                        key={p.id}
                        className="flex flex-col justify-between border-b border-r border-rule p-5 hover:bg-ledger/60"
                      >
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
                            <span
                              className="font-mono font-semibold"
                              style={{ color: p.categoryColor }}
                            >
                              {p.category}
                            </span>
                            <div className="flex items-center gap-1.5">
                              {p.pdfUrl && (
                                <span className="border border-teal/40 bg-teal-soft px-1.5 py-0.5 font-mono text-teal">
                                  OA PDF
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => toggleComparePaper(p)}
                                className={`border px-1.5 py-0.5 font-mono ${
                                  compared ? "border-vermilion text-vermilion" : "border-rule text-ink-muted hover:border-ink"
                                }`}
                                aria-label="Compare paper"
                              >
                                <Scale className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleSavePaper(p)}
                                className={`border px-1.5 py-0.5 font-mono ${
                                  saved ? "border-teal text-teal" : "border-rule text-ink-muted hover:border-ink"
                                }`}
                                aria-label="Save paper"
                              >
                                {saved ? <Check className="h-3 w-3" /> : <Bookmark className="h-3 w-3" />}
                              </button>
                            </div>
                          </div>
                          <h3 className="mt-2 text-base font-semibold leading-snug text-ink">
                            <Link
                              href={`/papers/${encodeURIComponent(p.id)}`}
                              className="hover:text-vermilion"
                            >
                              {p.title}
                            </Link>
                          </h3>
                          <p className="mt-1.5 font-mono text-[11px] text-ink-muted tabular-nums">
                            {p.year ?? "n.d."} · {p.venue}
                            {p.citationCount !== null ? ` · ${p.citationCount} cites` : ""}
                          </p>
                          <p className="mt-2.5 line-clamp-3 text-xs leading-relaxed text-ink-muted">
                            {p.abstract || "No abstract indexed."}
                          </p>
                        </div>

                        <div className="mt-4 flex flex-wrap gap-2 border-t border-rule pt-3">
                          <a
                            href={p.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="border border-rule px-2.5 py-1.5 text-[11px] font-medium text-ink hover:border-ink"
                          >
                            Web ↗
                          </a>
                          <button
                            type="button"
                            onClick={() => setReaderPaper(p)}
                            className="bg-ink px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-vermilion"
                          >
                            Read in-app
                          </button>
                          <button
                            type="button"
                            onClick={() => setSummaryPaper(p)}
                            className="border border-vermilion/40 bg-vermilion-soft px-2.5 py-1.5 text-[11px] font-semibold text-vermilion hover:bg-vermilion hover:text-white"
                          >
                            Summary
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* ==================== APPROACH SEGREGATION PREVIEW ==================== */}
      <section className="border-b border-ink bg-[#0A0A0A] text-white">
        <div className="mx-auto max-w-editorial px-4 py-14 sm:px-6 lg:px-10 lg:py-20">
          <div className="sw-reveal grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <h2 className="display-chapter text-white">
                Papers grouped by actual method, not dumped in a flat list.
              </h2>
            </div>
            <div className="lg:col-span-5">
              <p className="text-sm leading-relaxed text-white/70">
                PaperBuckets reads retrieved titles, abstracts, and concepts to separate literature
                into distinct sub-approaches. Uncertain entries always land in an explicit Other /
                Unclassified bucket.
              </p>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-y border-white/15 py-4">
            <div className="flex flex-wrap gap-2">
              {SEGREGATION_EXAMPLES.map((ex, i) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => setExampleIdx(i)}
                  className={`border px-4 py-2 text-xs font-semibold transition ${
                    i === exampleIdx
                      ? "border-vermilion bg-vermilion text-white"
                      : "border-white/25 text-white/80 hover:border-white hover:text-white"
                  }`}
                >
                  {ex.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                window.scrollTo({ top: 0, behavior: "smooth" });
                runTopicFetch(activeExample.query);
              }}
              className="link-ink text-xs font-semibold text-[#ff6b86]"
            >
              Fetch live results now <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 divide-y divide-white/15 border-b border-white/15 md:grid-cols-2 md:divide-y-0">
            {activeExample.groups.map((g, i) => (
              <div
                key={`${activeExample.id}-${g.name}`}
                className={`p-6 sm:p-8 ${i % 2 === 1 ? "md:border-l md:border-white/15" : ""} ${
                  i >= 2 ? "md:border-t md:border-white/15" : ""
                }`}
              >
                <span className="inline-block h-1.5 w-8" style={{ backgroundColor: g.color === "#0A0A0A" ? "#FFFFFF" : g.color }} />
                <h3 className="mt-4 text-xl font-semibold tracking-tight text-white">{g.name}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/65">{g.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== THREE READING ACTIONS ==================== */}
      <section className="border-b border-ink bg-white">
        <div className="mx-auto max-w-editorial px-4 py-16 sm:px-6 lg:px-10 lg:py-24">
          <div className="sw-reveal mb-12 max-w-2xl">
            <h2 className="display-chapter">Three ways to inspect every paper.</h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted sm:text-base">
              Every result links directly to its publisher, opens inside our SSRF-safe reader with
              an embedded open-access PDF stream, and offers a grounded 14-section summary.
            </p>
          </div>

          <div className="sw-reveal grid grid-cols-1 border-l border-t border-ink md:grid-cols-3">
            <div className="border-b border-r border-ink p-7">
              <span className="font-mono text-xs text-vermilion">Web</span>
              <h3 className="mt-4 text-xl font-semibold tracking-tight">Open original page</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                Direct DOI resolver, arXiv abstract, PubMed record, or journal landing page in a new
                tab. Never invents URLs or bypasses paywalls.
              </p>
            </div>
            <div className="border-b border-r border-ink p-7">
              <span className="font-mono text-xs text-cobalt">In-App PDF</span>
              <h3 className="mt-4 text-xl font-semibold tracking-tight">Read inside PaperBuckets</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                Embedded PDF viewer backed by a guarded open-access PDF proxy when publishers block
                frames, plus complete metadata, citations, and personal notes.
              </p>
            </div>
            <div className="border-b border-r border-ink p-7">
              <span className="font-mono text-xs text-teal">Cached Summary</span>
              <h3 className="mt-4 text-xl font-semibold tracking-tight">14-section explanation</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                Background, problem, methodology, tools, results, and limitations grounded strictly in
                indexed text. Explicitly states whether generated by AI or extractive mode.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== DATASET ARCHIVES ==================== */}
      <section className="border-b border-ink bg-ledger">
        <div className="mx-auto grid max-w-editorial grid-cols-1 gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-10 lg:py-24">
          <div className="sw-reveal lg:col-span-5">
            <h2 className="display-chapter">Datasets from five open repositories.</h2>
            <p className="mt-4 text-sm leading-relaxed text-ink-muted sm:text-base">
              Search real datasets for machine learning, computer vision, NLP, and engineering
              projects with verified formats, licenses, and direct repository links.
            </p>
            <div className="mt-7">
              <Link
                href="/datasets"
                className="btn-wipe inline-flex items-center gap-2 border border-ink bg-ink px-6 py-3 text-xs font-semibold text-white transition"
              >
                Explore datasets <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="sw-reveal border-t border-ink lg:col-span-7">
            {DATASET_ARCHIVES.map((d) => (
              <Link
                key={d.code}
                href={d.href}
                className="group flex items-center justify-between gap-4 border-b border-rule py-4 transition-colors hover:bg-white hover:px-4"
              >
                <div className="flex items-center gap-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center border border-ink font-mono text-xs font-semibold group-hover:bg-ink group-hover:text-white">
                    {d.code}
                  </span>
                  <div>
                    <h3 className="text-base font-semibold text-ink">{d.name}</h3>
                    <p className="text-xs text-ink-muted">{d.scope}</p>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-ink-muted group-hover:text-vermilion" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== SWISS RED CLOSING CTA ==================== */}
      <section className="bg-vermilion text-white">
        <div className="mx-auto flex max-w-editorial flex-col items-start justify-between gap-8 px-4 py-16 sm:px-6 lg:flex-row lg:items-end lg:px-10 lg:py-20">
          <h2 className="display-chapter max-w-2xl text-white">
            Stop opening thirty browser tabs for one literature review.
          </h2>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/research"
              className="inline-flex items-center gap-2 border border-white bg-white px-6 py-3 text-xs font-semibold text-ink transition hover:bg-ink hover:text-white hover:border-ink"
            >
              Open Research <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => {
                window.scrollTo({ top: 0, behavior: "smooth" });
                setMode("direct");
              }}
              className="inline-flex items-center gap-2 border border-white px-6 py-3 text-xs font-semibold text-white transition hover:bg-white hover:text-ink"
            >
              Fetch by DOI / arXiv
            </button>
          </div>
        </div>
      </section>

      <InAppReaderModal
        paper={readerPaper}
        onClose={() => setReaderPaper(null)}
        onShowSummary={(p) => setSummaryPaper(p)}
        onSavePaper={toggleSavePaper}
        isSaved={readerPaper ? savedPaperIds.has(readerPaper.id) : false}
      />

      <SummaryModal
        paper={summaryPaper}
        onClose={() => setSummaryPaper(null)}
        onOpenInApp={(p) => setReaderPaper(p)}
      />
    </div>
  );
}
