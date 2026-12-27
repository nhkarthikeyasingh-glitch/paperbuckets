"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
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
  RotateCcw,
} from "lucide-react";
import type { PaperItem, SearchResponse } from "@/lib/types";
import { useApp } from "./AppProvider";
import AmbientAtomsCanvas from "./AmbientAtomsCanvas";
import LiquidWaveButton from "./LiquidWaveButton";
import { LiquidGlassButton } from "./LiquidGlassMount";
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
  { label: "Attention Is All You Need", value: "1706.03762" },
  { label: "Deep Learning (Nature)", value: "10.1038/nature14539" },
  { label: "OpenAlex W2741809807", value: "W2741809807" },
];

const PAPER_APIS = [
  { name: "OpenAlex", note: "250M+ works & citations" },
  { name: "arXiv", note: "Preprints + open PDFs" },
  { name: "Crossref", note: "DOIs & journal records" },
  { name: "Semantic Scholar", note: "Citation graph & links" },
  { name: "Europe PMC", note: "Biomedical + OA PDFs" },
  { name: "DOAJ", note: "Open-access journals" },
  { name: "Unpaywall", note: "DOI-to-PDF resolver" },
];

const PIPELINE_LAYERS = [
  {
    step: "01",
    title: "Query & identifier router",
    tag: "instant parse",
    desc: "Detects whether your input is a free-text research topic, DOI, arXiv ID, PubMed ID, OpenAlex ID, or public article URL.",
    chips: ["parsePaperIdentifier", "zod", "POST /api/paper/fetch"],
  },
  {
    step: "02",
    title: "6 parallel academic APIs",
    tag: "zero paid keys",
    desc: "Fans out concurrently across OpenAlex, arXiv, Crossref, Semantic Scholar, Europe PMC, and DOAJ with timeouts and polite rate-limit handling.",
    chips: ["OpenAlex", "arXiv", "Crossref", "Europe PMC", "DOAJ", "S2"],
  },
  {
    step: "03",
    title: "Normalizer & deduplicator",
    tag: "verified fields",
    desc: "Merges duplicate entries by DOI and normalized title while keeping every upstream source attribution and never inventing missing counts.",
    chips: ["DOI merge", "source attribution", "SQLite cache"],
  },
  {
    step: "04",
    title: "Dynamic approach buckets",
    tag: "multi-label",
    desc: "Clusters retrieved literature into real sub-approaches from actual titles and abstracts. Uncertain records stay honest inside Other / Unclassified.",
    chips: ["segregation.ts", "heuristic + AI", "timeline SVG"],
  },
  {
    step: "05",
    title: "SSRF-safe PDF proxy & summary",
    tag: "in-app reading",
    desc: "Streams legal open-access PDFs inside the app, blocks private IPs/redirects, and caches grounded 14-section explanations.",
    chips: ["GET /api/paper/pdf", "14 sections", "Unpaywall"],
  },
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
      { name: "YOLO & Single-Stage", desc: "Real-time one-stage detectors optimized for throughput and edge deployment.", color: "#7cb0ff" },
      { name: "CNN & Two-Stage", desc: "Faster R-CNN, ResNet, and feature-pyramid convolutional backbones.", color: "#4fd6a0" },
      { name: "Transformer & DETR", desc: "Set-prediction and attention-based end-to-end detectors.", color: "#a78bfa" },
      { name: "Hybrid & Fusion", desc: "Multi-modal RGB-LiDAR stacks, ensembles, and distilled pipelines.", color: "#f2c27b" },
    ],
  },
  {
    id: "cool",
    label: "Battery Cooling",
    query: "battery cooling",
    groups: [
      { name: "Liquid & Immersion", desc: "Cold plates, microchannels, nanofluids, and dielectric immersion.", color: "#7cb0ff" },
      { name: "Phase Change Materials", desc: "Latent-heat paraffin matrices and expanded-graphite composites.", color: "#f58aa6" },
      { name: "Air & Ventilation", desc: "Forced convection ducts, spacing layouts, and finned sinks.", color: "#4fd6a0" },
      { name: "Heat Pipes", desc: "Vapor chambers, thermosiphons, and two-phase spreaders.", color: "#f2c27b" },
    ],
  },
  {
    id: "med",
    label: "Medical Imaging",
    query: "medical image classification",
    groups: [
      { name: "CNN Backbones", desc: "DenseNet, ResNet, EfficientNet, and U-Net diagnostic encoders.", color: "#4fd6a0" },
      { name: "Vision Transformers", desc: "ViT, Swin, and hybrid attention architectures for MRI and CT.", color: "#7cb0ff" },
      { name: "Transfer Learning", desc: "Pretrained adaptation and self-supervised methods for scarce labels.", color: "#f58aa6" },
      { name: "Ensemble & Multi-View", desc: "Multi-plane clinical fusion combining scans and metadata.", color: "#f2c27b" },
    ],
  },
];

export default function LandingPageClient() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const { theme, replayIntro, savedPaperIds, comparePapers, toggleSavePaper, toggleComparePaper } = useApp();

  const [mode, setMode] = useState<"topic" | "direct">("topic");
  const [inputValue, setInputValue] = useState("");
  const [fetching, setFetching] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [topicResults, setTopicResults] = useState<SearchResponse | null>(null);
  const [directPaper, setDirectPaper] = useState<PaperItem | null>(null);
  const [selectedBucket, setSelectedBucket] = useState<string | null>(null);
  const [exampleIdx, setExampleIdx] = useState(0);

  const [readerPaper, setReaderPaper] = useState<PaperItem | null>(null);
  const [summaryPaper, setSummaryPaper] = useState<PaperItem | null>(null);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>(".pb-reveal").forEach((el) => {
        gsap.from(el, {
          y: 20,
          duration: 0.6,
          ease: "power3.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: el,
            start: "top 95%",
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
    <div ref={rootRef} className="relative bg-paper text-ink">
      {/* ==================== HERO: ATMOSPHERIC LIQUID-GLASS FETCH DESK ==================== */}
      <section className="pb-grid-bg relative -mt-[68px] overflow-hidden border-b border-rule pt-28 pb-16 sm:pt-32 lg:pb-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ background: "var(--hero-glow)" }}
        />
        <AmbientAtomsCanvas theme={theme} />

        <div className="relative z-10 mx-auto max-w-editorial px-4 sm:px-6 lg:px-10">
          {/* Status chip row */}
          <div className="mb-7 flex flex-wrap items-center justify-center gap-2.5">
            <span className="pb-glass inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 font-mono text-[11px] text-ink">
              <span className="h-1.5 w-1.5 rounded-full bg-teal pb-live-dot" />
              6 live academic APIs · free
            </span>
            <button
              type="button"
              onClick={replayIntro}
              className="pb-glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-[11px] text-ink-muted transition hover:scale-105 hover:text-ink"
            >
              <RotateCcw className="h-3 w-3 text-vermilion" />
              Replay atom logo intro
            </button>
          </div>

          {/* Centered condensing headline */}
          <div className="mx-auto max-w-4xl text-center">
            <h1 className="display-hero pb-condense text-ink">
              Fetch any paper.{" "}
              <span className="text-metal">Watch ideas connect.</span>
            </h1>

            <p className="pb-condense mx-auto mt-6 max-w-2xl text-[15.5px] leading-relaxed text-ink-muted sm:text-[17.5px]" style={{ animationDelay: "140ms" }}>
              Search OpenAlex, arXiv, Crossref, Semantic Scholar, Europe PMC, and DOAJ in parallel —
              or paste any DOI, arXiv ID, PubMed ID, OpenAlex ID, or URL to fetch its metadata,
              open-access PDF, and grounded summary right here.
            </p>
          </div>

          {/* Dual-mode Liquid Glass Fetch Capsule */}
          <div className="mx-auto mt-10 max-w-3xl">
            <div className="mb-3 flex justify-center">
              <div className="pb-glass inline-flex rounded-full p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode("topic");
                    setFetchError(null);
                  }}
                  className={`relative inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                    mode === "topic" ? "text-[var(--pb-accent-contrast)]" : "text-ink-muted hover:text-ink"
                  }`}
                >
                  {mode === "topic" && (
                    <motion.span
                      layoutId="pb-fetch-mode-lens"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 z-0 rounded-full bg-vermilion shadow-sm"
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-2">
                    <Search className="h-3.5 w-3.5" />
                    Search by topic
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("direct");
                    setFetchError(null);
                  }}
                  className={`relative inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                    mode === "direct" ? "text-[var(--pb-accent-contrast)]" : "text-ink-muted hover:text-ink"
                  }`}
                >
                  {mode === "direct" && (
                    <motion.span
                      layoutId="pb-fetch-mode-lens"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 z-0 rounded-full bg-vermilion shadow-sm"
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-2">
                    <Link2 className="h-3.5 w-3.5" />
                    Fetch by DOI / arXiv / URL
                  </span>
                </button>
              </div>
            </div>

            <form
              onSubmit={handleSubmit}
              className="pb-glass-panel flex flex-col gap-2 rounded-2xl p-2 sm:flex-row sm:items-center sm:rounded-full"
            >
              <label htmlFor="pb-live-fetch" className="sr-only">
                {mode === "topic"
                  ? "Search research topic"
                  : "Enter DOI, arXiv ID, PubMed ID, OpenAlex ID, or URL"}
              </label>
              <div className="relative z-10 flex flex-1 items-center pl-3">
                {mode === "topic" ? (
                  <Search className="h-4 w-4 shrink-0 text-vermilion" />
                ) : (
                  <Link2 className="h-4 w-4 shrink-0 text-vermilion" />
                )}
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
                  className="w-full bg-transparent px-3 py-3 text-sm text-ink placeholder:text-ink-muted/70 focus:outline-none sm:text-[15px]"
                />
              </div>
              <LiquidWaveButton
                type="submit"
                disabled={fetching}
                className="relative z-10 shrink-0 px-6 py-3 text-xs"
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
              </LiquidWaveButton>
            </form>

            {/* Quick live triggers */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs">
              <span className="font-mono text-[11px] text-ink-muted">
                {mode === "topic" ? "Try topic:" : "Try ID:"}
              </span>
              {mode === "topic"
                ? QUICK_TOPICS.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => runTopicFetch(t)}
                      className="pb-glass rounded-full px-3 py-1 font-mono text-[11px] text-ink-muted transition hover:-translate-y-0.5 hover:text-ink"
                    >
                      {t}
                    </button>
                  ))
                : DIRECT_EXAMPLES.map((ex) => (
                    <button
                      key={ex.value}
                      type="button"
                      onClick={() => runDirectFetch(ex.value)}
                      className="pb-glass rounded-full px-3 py-1 font-mono text-[11px] text-ink-muted transition hover:-translate-y-0.5 hover:text-ink"
                    >
                      {ex.label}
                    </button>
                  ))}
            </div>
          </div>

          {/* Connected API pills row */}
          <div className="mx-auto mt-10 flex max-w-4xl flex-wrap items-center justify-center gap-2">
            {PAPER_APIS.map((api) => (
              <span
                key={api.name}
                title={api.note}
                className="inline-flex items-center gap-1.5 rounded-full border border-rule bg-ledger/60 px-3 py-1 font-mono text-[10.5px] text-ink-muted"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-teal/80" />
                <strong className="font-medium text-ink">{api.name}</strong>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== INLINE LIVE RESULTS DESK ==================== */}
      {(fetching || fetchError || directPaper || topicResults) && (
        <section className="border-b border-rule bg-ledger/50 py-10">
          <div className="mx-auto max-w-editorial px-4 sm:px-6 lg:px-10">
            {fetching && (
              <div className="pb-glass-panel flex items-center gap-3 rounded-2xl p-6 text-sm font-medium text-ink">
                <Loader2 className="h-4 w-4 animate-spin text-vermilion" />
                <span>
                  {mode === "direct"
                    ? `Resolving “${inputValue}” across Crossref, OpenAlex, arXiv, Unpaywall, and Europe PMC…`
                    : `Fetching “${inputValue}” from 6 academic APIs in parallel and clustering approaches…`}
                </span>
              </div>
            )}

            {!fetching && fetchError && (
              <div className="pb-glass flex items-start gap-3 rounded-2xl border border-[#f58aa6]/50 p-5 text-sm text-[#f58aa6]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-semibold">Could not fetch that item</p>
                  <p className="mt-1 text-xs opacity-90">{fetchError}</p>
                </div>
              </div>
            )}

            {/* Direct single-paper result */}
            {!fetching && directPaper && (
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                className="pb-glass-panel rounded-2xl p-6 sm:p-8"
              >
                <div className="relative z-10">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rule pb-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-vermilion px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--accent-contrast)]">
                        Fetched directly
                      </span>
                      {directPaper.sources.map((s) => (
                        <span key={s} className="rounded-full border border-rule px-2.5 py-0.5 font-mono text-[10px] text-ink-muted">
                          {s}
                        </span>
                      ))}
                      {directPaper.pdfUrl && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-teal/40 bg-teal-soft px-2.5 py-0.5 font-mono text-[10px] text-teal">
                          <FileText className="h-3 w-3" /> Open-access PDF ready
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleSavePaper(directPaper)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                        savedPaperIds.has(directPaper.id)
                          ? "border-teal bg-teal-soft text-teal"
                          : "border-rule text-ink hover:border-rule-strong"
                      }`}
                    >
                      {savedPaperIds.has(directPaper.id) ? <Check className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
                      {savedPaperIds.has(directPaper.id) ? "Saved" : "Save"}
                    </button>
                  </div>

                  <h2 className="mt-5 font-display text-2xl font-bold leading-tight tracking-tight text-ink sm:text-3xl">
                    {directPaper.title}
                  </h2>
                  <p className="mt-2 font-mono text-xs text-ink-muted">
                    {directPaper.authors.join(", ") || "Authors not listed"} ·{" "}
                    <span className="tabular-nums">{directPaper.year ?? "n.d."}</span> ·{" "}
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
                    <LiquidWaveButton onClick={() => setReaderPaper(directPaper)}>
                      <FileText className="h-3.5 w-3.5" />
                      {directPaper.pdfUrl ? "Read PDF in-app" : "Open in-app reader"}
                    </LiquidWaveButton>
                    <button
                      type="button"
                      onClick={() => setSummaryPaper(directPaper)}
                      className="inline-flex items-center gap-2 rounded-full border border-vermilion/45 bg-vermilion-soft px-4 py-2.5 text-xs font-semibold text-vermilion transition hover:scale-105"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      14-section summary
                    </button>
                    <Link
                      href={`/papers/${encodeURIComponent(directPaper.id)}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-rule px-4 py-2.5 text-xs font-semibold text-ink transition hover:border-rule-strong"
                    >
                      Full paper page <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <a
                      href={directPaper.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full border border-rule px-4 py-2.5 text-xs font-medium text-ink-muted transition hover:border-rule-strong hover:text-ink"
                    >
                      Original source <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Topic search results inline */}
            {!fetching && topicResults && (
              <div>
                <div className="mb-5 flex flex-wrap items-end justify-between gap-4 border-b border-rule pb-4">
                  <div>
                    <h2 className="font-display text-2xl font-bold tracking-tight text-ink">
                      {topicResults.totalCount} papers for “{topicResults.query}”
                    </h2>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {topicResults.providerStatuses
                        .filter((ps) => ps.status !== "unconfigured")
                        .map((ps) => (
                          <span
                            key={ps.name}
                            className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] ${
                              ps.status === "ok"
                                ? "border-teal/40 bg-teal-soft text-teal"
                                : "border-ochre/40 text-ochre"
                            }`}
                          >
                            {ps.name}: {ps.status === "ok" ? ps.count : ps.status}
                          </span>
                        ))}
                    </div>
                  </div>
                  <Link
                    href={`/research?q=${encodeURIComponent(topicResults.query)}`}
                    className="pb-glass inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-ink transition hover:scale-105"
                  >
                    Open all {topicResults.totalCount} + filters <ArrowRight className="h-3.5 w-3.5 text-vermilion" />
                  </Link>
                </div>

                {/* Wrapped bucket selector */}
                <div className="mb-6 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedBucket(null)}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                      selectedBucket === null
                        ? "border-vermilion bg-vermilion text-[var(--accent-contrast)]"
                        : "border-rule bg-plate text-ink hover:border-rule-strong"
                    }`}
                  >
                    All ({topicResults.totalCount})
                  </button>
                  {topicResults.buckets.map((b) => (
                    <button
                      key={b.slug}
                      type="button"
                      onClick={() => setSelectedBucket(b.slug)}
                      className={`rounded-full border px-3.5 py-1.5 text-xs font-medium text-ink transition hover:border-rule-strong ${
                        selectedBucket === b.slug ? "bg-vermilion-soft border-vermilion" : "border-rule bg-plate"
                      }`}
                    >
                      <span className="inline-flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: b.color }} />
                        {b.title}
                        <span className="font-mono text-[10px] text-ink-muted tabular-nums">
                          {b.paperCount}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {visibleTopicPapers.map((p) => {
                    const saved = savedPaperIds.has(p.id);
                    const compared = comparePapers.some((c) => c.id === p.id);
                    return (
                      <article
                        key={p.id}
                        className="pb-glass-panel flex flex-col justify-between rounded-2xl p-5 hover:-translate-y-0.5"
                      >
                        <div className="relative z-10">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
                            <span
                              className="rounded-full border px-2 py-0.5 font-mono font-medium"
                              style={{ borderColor: p.categoryColor, color: p.categoryColor }}
                            >
                              {p.category}
                            </span>
                            <div className="flex items-center gap-1.5">
                              {p.pdfUrl && (
                                <span className="rounded-full border border-teal/40 bg-teal-soft px-2 py-0.5 font-mono text-teal">
                                  OA PDF
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => toggleComparePaper(p)}
                                className={`rounded-full border p-1 ${
                                  compared ? "border-vermilion text-vermilion" : "border-rule text-ink-muted hover:text-ink"
                                }`}
                                aria-label="Compare paper"
                              >
                                <Scale className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleSavePaper(p)}
                                className={`rounded-full border p-1 ${
                                  saved ? "border-teal text-teal" : "border-rule text-ink-muted hover:text-ink"
                                }`}
                                aria-label="Save paper"
                              >
                                {saved ? <Check className="h-3 w-3" /> : <Bookmark className="h-3 w-3" />}
                              </button>
                            </div>
                          </div>
                          <h3 className="mt-3 font-display text-base font-semibold leading-snug text-ink">
                            <Link
                              href={`/papers/${encodeURIComponent(p.id)}`}
                              className="transition hover:text-vermilion"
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

                        <div className="relative z-10 mt-4 flex flex-wrap gap-2 border-t border-rule pt-3">
                          <a
                            href={p.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-full border border-rule px-3 py-1.5 text-[11px] font-medium text-ink transition hover:border-rule-strong"
                          >
                            Web ↗
                          </a>
                          <button
                            type="button"
                            onClick={() => setReaderPaper(p)}
                            className="rounded-full bg-vermilion px-3 py-1.5 text-[11px] font-semibold text-[var(--accent-contrast)] transition hover:opacity-90"
                          >
                            Read in-app
                          </button>
                          <button
                            type="button"
                            onClick={() => setSummaryPaper(p)}
                            className="rounded-full border border-vermilion/40 bg-vermilion-soft px-3 py-1.5 text-[11px] font-semibold text-vermilion transition hover:bg-vermilion hover:text-[var(--accent-contrast)]"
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

      {/* ==================== TELEMETRY STRIP ==================== */}
      <section className="border-b border-rule bg-ledger/35">
        <div className="mx-auto grid max-w-editorial grid-cols-2 divide-y divide-rule md:grid-cols-4 md:divide-x md:divide-y-0">
          {[
            { num: "6", label: "Academic APIs queried in parallel per topic" },
            { num: "5", label: "Open ML dataset archives connected live" },
            { num: "14", label: "Structured sections in grounded summaries" },
            { num: "0", label: "Paid API keys required to search & fetch" },
          ].map((stat) => (
            <div key={stat.label} className="px-6 py-8 sm:px-8">
              <strong className="font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl tabular-nums">
                {stat.num}
              </strong>
              <p className="mt-2 text-xs leading-relaxed text-ink-muted">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ==================== APPROACH SEGREGATION STAGE ==================== */}
      <section className="pb-grid-bg relative border-b border-rule py-16 lg:py-24">
        <div className="mx-auto max-w-editorial px-4 sm:px-6 lg:px-10">
          <div className="pb-reveal grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <span className="meta-label inline-flex items-center gap-2 text-vermilion">
                <span className="h-1.5 w-1.5 rounded-full bg-vermilion" />
                Dynamic Clustering
              </span>
              <h2 className="display-chapter mt-3 text-ink">
                Papers grouped by actual method, not dumped in a flat list.
              </h2>
            </div>
            <div className="lg:col-span-5">
              <p className="text-sm leading-relaxed text-ink-muted">
                PaperBuckets reads retrieved titles, abstracts, and concepts to separate literature
                into distinct sub-approaches. Uncertain entries always land in an explicit Other /
                Unclassified bucket.
              </p>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-y border-rule py-4">
            <div className="pb-glass inline-flex flex-wrap gap-1 rounded-full p-1">
              {SEGREGATION_EXAMPLES.map((ex, i) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => setExampleIdx(i)}
                  className={`relative rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                    i === exampleIdx ? "text-[var(--pb-accent-contrast)]" : "text-ink-muted hover:text-ink"
                  }`}
                >
                  {i === exampleIdx && (
                    <motion.span
                      layoutId="pb-seg-tab-lens"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 z-0 rounded-full bg-vermilion"
                    />
                  )}
                  <span className="relative z-10">{ex.label}</span>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                window.scrollTo({ top: 0, behavior: "smooth" });
                runTopicFetch(activeExample.query);
              }}
              className="link-ink text-xs font-semibold text-vermilion"
            >
              Fetch live results now <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
            {activeExample.groups.map((g) => (
              <div
                key={`${activeExample.id}-${g.name}`}
                className="pb-glass-panel rounded-2xl p-6 sm:p-7 hover:-translate-y-0.5"
              >
                <div className="relative z-10">
                  <span
                    className="inline-block h-1.5 w-10 rounded-full"
                    style={{ backgroundColor: g.color }}
                  />
                  <h3 className="mt-4 font-display text-xl font-semibold tracking-tight text-ink">
                    {g.name}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">{g.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== 5-LAYER VERTICAL PIPELINE SPINE ==================== */}
      <section className="border-b border-rule py-16 lg:py-24">
        <div className="mx-auto grid max-w-editorial grid-cols-1 gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-10">
          <div className="pb-reveal lg:sticky lg:top-28 lg:col-span-5 lg:self-start">
            <span className="meta-label inline-flex items-center gap-2 text-teal">
              <span className="h-1.5 w-1.5 rounded-full bg-teal pb-live-dot" />
              How It Works
            </span>
            <h2 className="display-chapter mt-3 text-ink">
              Five layers, from query to readable PDF.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-ink-muted">
              Every request moves through verified open APIs, deduplication, dynamic clustering, and
              an SSRF-hardened open-access PDF proxy — with graceful fallbacks whenever a provider
              throttles.
            </p>
            <div className="mt-7 grid grid-cols-3 gap-3 border-t border-rule pt-5">
              <div>
                <span className="meta-label block text-[10px] text-ink-muted">Transport</span>
                <strong className="mt-1 block text-xs font-semibold text-ink">REST + Proxy</strong>
              </div>
              <div>
                <span className="meta-label block text-[10px] text-ink-muted">Glass UI</span>
                <strong className="mt-1 block text-xs font-semibold text-ink">WebGL2 + CSS</strong>
              </div>
              <div>
                <span className="meta-label block text-[10px] text-ink-muted">Storage</span>
                <strong className="mt-1 block text-xs font-semibold text-ink">SQLite / PG</strong>
              </div>
            </div>
          </div>

          <div className="relative space-y-4 pl-7 lg:col-span-7">
            {/* Glowing vertical spine */}
            <div
              aria-hidden="true"
              className="absolute bottom-4 left-2 top-3 w-px bg-gradient-to-b from-vermilion via-rule to-vermilion"
            />
            {PIPELINE_LAYERS.map((layer, idx) => (
              <div
                key={layer.step}
                className="pb-reveal pb-glass-panel relative rounded-2xl p-6 hover:-translate-y-0.5"
              >
                <span
                  aria-hidden="true"
                  className={`absolute -left-[25px] top-7 h-2.5 w-2.5 rounded-full ${
                    idx === PIPELINE_LAYERS.length - 1
                      ? "bg-vermilion shadow-[0_0_16px_var(--accent)]"
                      : "border border-vermilion bg-paper"
                  }`}
                />
                <div className="relative z-10">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-base font-semibold text-ink sm:text-lg">
                      <span className="mr-2 font-mono text-xs text-vermilion">{layer.step}</span>
                      {layer.title}
                    </h3>
                    <span className="font-mono text-[10.5px] text-ink-muted">{layer.tag}</span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">{layer.desc}</p>
                  <div className="mt-3.5 flex flex-wrap gap-1.5">
                    {layer.chips.map((chip) => (
                      <span
                        key={chip}
                        className="rounded-md border border-rule bg-ledger/70 px-2 py-0.5 font-mono text-[10.5px] text-ink-muted"
                      >
                        {chip}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== DATASET ARCHIVES ==================== */}
      <section className="border-b border-rule bg-ledger/40 py-16 lg:py-24">
        <div className="mx-auto grid max-w-editorial grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-10">
          <div className="pb-reveal lg:col-span-5">
            <span className="meta-label text-vermilion">ML Datasets</span>
            <h2 className="display-chapter mt-3 text-ink">
              Datasets from five open repositories.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-ink-muted">
              Search real datasets for machine learning, computer vision, NLP, and engineering
              projects with verified formats, licenses, and direct repository links.
            </p>
            <div className="mt-7">
              <Link
                href="/datasets"
                className="pb-glass inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs font-semibold text-ink transition hover:-translate-y-0.5"
              >
                Explore datasets <ArrowRight className="h-3.5 w-3.5 text-vermilion" />
              </Link>
            </div>
          </div>

          <div className="pb-reveal space-y-2.5 lg:col-span-7">
            {DATASET_ARCHIVES.map((d) => (
              <Link
                key={d.code}
                href={d.href}
                className="pb-glass group flex items-center justify-between gap-4 rounded-2xl p-4 hover:-translate-y-0.5"
              >
                <div className="relative z-10 flex items-center gap-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rule bg-ledger font-mono text-xs font-semibold text-vermilion transition group-hover:bg-vermilion group-hover:text-[var(--accent-contrast)]">
                    {d.code}
                  </span>
                  <div>
                    <h3 className="font-display text-base font-semibold text-ink">{d.name}</h3>
                    <p className="text-xs text-ink-muted">{d.scope}</p>
                  </div>
                </div>
                <ArrowUpRight className="relative z-10 h-4 w-4 shrink-0 text-ink-muted transition group-hover:text-vermilion" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== CLOSING LIQUID-GLASS CTA ==================== */}
      <section className="pb-grid-bg relative overflow-hidden py-20 lg:py-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ background: "var(--hero-glow)" }}
        />
        <div className="relative z-10 mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-10">
          <h2 className="display-chapter text-ink">
            Stop opening thirty tabs for one{" "}
            <span className="text-metal">literature review.</span>
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-ink-muted">
            Open the full workspace to filter by year, source, author, and open-access status — or
            paste any DOI/arXiv ID right on top.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <LiquidGlassButton
              material="tinted"
              size="lg"
              label="Open Research Workspace"
              style={{
                background: theme === "dark" ? "#818cf8" : "#4f46e5",
                color: theme === "dark" ? "#060914" : "#ffffff",
              }}
              onClick={() => {
                window.location.href = "/research";
              }}
            />
            <LiquidWaveButton
              variant="ghost"
              onClick={() => {
                window.scrollTo({ top: 0, behavior: "smooth" });
                setMode("direct");
              }}
              className="px-6 py-3 text-sm"
            >
              Fetch by DOI / arXiv
            </LiquidWaveButton>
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
