"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  Search,
  ExternalLink,
  RotateCw,
  SlidersHorizontal,
  Download,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Clock,
  Info,
} from "lucide-react";
import type { PaperItem, SearchResponse, CitationFormat } from "@/lib/types";
import { exportMultipleCitations } from "@/lib/citations";
import { useApp } from "./AppProvider";
import PaperCardEditorial from "./PaperCardEditorial";
import ResearchTimeline from "./ResearchTimeline";
import InAppReaderModal from "./InAppReaderModal";
import SummaryModal from "./SummaryModal";

const SUGGESTIONS = [
  "object detection",
  "battery cooling",
  "solar car",
  "wireless charging",
  "medical image classification",
  "solid state battery",
];

const PAGE_SIZE = 10;

export default function ResearchWorkspace() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    savedPaperIds,
    comparePapers,
    toggleSavePaper,
    toggleComparePaper,
    toast,
  } = useApp();

  const urlQuery = searchParams.get("q") || "";
  const [inputQuery, setInputQuery] = useState(urlQuery || "object detection");
  const [activeQuery, setActiveQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<SearchResponse | null>(null);

  // Filters & controls
  const [selectedBucketSlug, setSelectedBucketSlug] = useState<string | null>(null);
  const [sourceFilter, setSourceFilter] = useState<string>("all");
  const [authorFilter, setAuthorFilter] = useState<string>("");
  const [yearFilter, setYearFilter] = useState<number | null>(null);
  const [minYear, setMinYear] = useState<string>("");
  const [oaOnly, setOaOnly] = useState(false);
  const [sortBy, setSortBy] = useState<"relevance" | "newest" | "citations">("relevance");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [showFilters, setShowFilters] = useState(false);

  // Modals
  const [readerPaper, setReaderPaper] = useState<PaperItem | null>(null);
  const [summaryPaper, setSummaryPaper] = useState<PaperItem | null>(null);

  const runSearch = useCallback(async (rawQ: string, forceRefresh = false) => {
    const q = rawQ.trim();
    if (!q) return;
    setLoading(true);
    setError(null);
    setActiveQuery(q);
    setInputQuery(q);
    setSelectedBucketSlug(null);
    setYearFilter(null);
    setSourceFilter("all");
    setVisibleCount(PAGE_SIZE);

    try {
      const res = await fetch(
        `/api/search?q=${encodeURIComponent(q)}${forceRefresh ? "&refresh=1" : ""}`
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Search failed.");
      setData(json as SearchResponse);
    } catch (err: any) {
      setError(err.message || "Unable to fetch papers right now.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const initial = urlQuery || "object detection";
    if (initial !== activeQuery) {
      runSearch(initial);
    }
  }, [urlQuery, activeQuery, runSearch]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = inputQuery.trim();
    if (!q) return;
    router.push(`/research?q=${encodeURIComponent(q)}`);
    if (q === urlQuery) runSearch(q);
  };

  const filteredPapers = useMemo(() => {
    if (!data) return [];
    let list = [...data.papers];

    if (selectedBucketSlug) {
      list = list.filter((p) => {
        const slugs = p.categorySlugs?.length ? p.categorySlugs : [p.categorySlug];
        return slugs.includes(selectedBucketSlug);
      });
    }
    if (sourceFilter !== "all") {
      list = list.filter((p) => p.sources.includes(sourceFilter));
    }
    if (oaOnly) {
      list = list.filter((p) => p.openAccess || p.isOpenAccessPdf);
    }
    if (yearFilter !== null) {
      list = list.filter((p) => p.year === yearFilter);
    }
    if (minYear.trim()) {
      const minY = parseInt(minYear, 10);
      if (Number.isFinite(minY)) list = list.filter((p) => (p.year ?? 0) >= minY);
    }
    if (authorFilter.trim()) {
      const needle = authorFilter.trim().toLowerCase();
      list = list.filter((p) =>
        p.authors.some((a) => a.toLowerCase().includes(needle))
      );
    }

    if (sortBy === "newest") {
      list.sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
    } else if (sortBy === "citations") {
      list.sort((a, b) => (b.citationCount ?? -1) - (a.citationCount ?? -1));
    }
    return list;
  }, [data, selectedBucketSlug, sourceFilter, oaOnly, yearFilter, minYear, authorFilter, sortBy]);

  const availableSources = useMemo(() => {
    if (!data) return [];
    return Array.from(new Set(data.papers.flatMap((p) => p.sources)));
  }, [data]);

  const activeBucket = data?.buckets.find((b) => b.slug === selectedBucketSlug) || null;
  const visiblePapers = filteredPapers.slice(0, visibleCount);
  const comparedIds = useMemo(() => new Set(comparePapers.map((p) => p.id)), [comparePapers]);

  const handleBatchExport = (fmt: CitationFormat) => {
    if (filteredPapers.length === 0) return;
    const text = exportMultipleCitations(filteredPapers.slice(0, 50), fmt);
    const ext = fmt === "bibtex" ? "bib" : fmt === "ris" ? "ris" : "txt";
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `paperbuckets-${activeQuery.replace(/\s+/g, "-")}.${ext}`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast(`Exported ${Math.min(50, filteredPapers.length)} citations (.${ext}).`);
  };

  return (
    <div className="bg-paper text-ink">
      {/* Masthead Search Strip */}
      <section className="pb-grid-bg border-b border-rule bg-ledger/60">
        <div className="mx-auto max-w-editorial px-4 py-10 sm:px-6 lg:px-10">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <span className="meta-label text-vermilion">Research Discovery Folio</span>
              <h1 className="display-chapter mt-2">
                {activeQuery ? (
                  <>
                    Literature on <em className="italic">“{activeQuery}”</em>
                  </>
                ) : (
                  "Search academic literature"
                )}
              </h1>
            </div>
            {data && (
              <div className="flex flex-wrap items-center gap-6 font-mono text-xs tabular-nums">
                <div>
                  <span className="meta-label block text-[9px] text-ink-muted">Unique</span>
                  <strong className="text-lg font-semibold text-ink">{data.totalCount}</strong>
                </div>
                <div>
                  <span className="meta-label block text-[9px] text-ink-muted">Duplicates Merged</span>
                  <strong className="text-lg font-semibold text-ink">{data.duplicatesRemoved}</strong>
                </div>
                <div>
                  <span className="meta-label block text-[9px] text-ink-muted">Buckets</span>
                  <strong className="text-lg font-semibold text-vermilion">{data.buckets.length}</strong>
                </div>
                <div>
                  <span className="meta-label block text-[9px] text-ink-muted">Open Access</span>
                  <strong className="text-lg font-semibold text-teal">{data.insights.openAccessShare}%</strong>
                </div>
              </div>
            )}
          </div>

          {/* Search Form */}
          <form
            onSubmit={handleSubmit}
            className="mt-7 flex flex-col border border-ink bg-plate sm:flex-row"
          >
            <div className="relative flex flex-1 items-center">
              <Search className="pointer-events-none ml-4 h-4 w-4 text-ink-muted" />
              <input
                type="text"
                value={inputQuery}
                onChange={(e) => setInputQuery(e.target.value)}
                placeholder="Enter any scientific or engineering topic…"
                className="w-full bg-transparent px-3 py-3.5 text-sm text-ink placeholder:text-ink-muted/70 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="btn-wipe inline-flex items-center justify-center gap-2 border-t border-ink bg-ink px-6 py-3.5 text-xs font-semibold uppercase tracking-widest text-paper transition sm:border-l sm:border-t-0 disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Search"}
            </button>
          </form>

          {/* Suggestions + Google Scholar */}
          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px]">
              <span className="meta-label text-[9px] text-ink-muted">Quick topics:</span>
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => router.push(`/research?q=${encodeURIComponent(s)}`)}
                  className={`font-mono transition hover:text-vermilion ${
                    activeQuery.toLowerCase() === s ? "text-vermilion underline underline-offset-4" : "text-ink-muted"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {data?.googleScholarUrl && (
                <a
                  href={data.googleScholarUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 border border-rule bg-plate px-2.5 py-1 font-mono text-[10px] text-ink transition hover:border-ink"
                  title="Google Scholar does not offer a public API; opens external search in a new tab"
                >
                  Open Google Scholar externally
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
              <a
                href="/#pb-live-fetch"
                className="inline-flex items-center gap-1 border border-vermilion/40 bg-vermilion-soft px-2.5 py-1 font-mono text-[10px] text-vermilion transition hover:bg-vermilion hover:text-[var(--accent-contrast)]"
              >
                Fetch by DOI / arXiv / URL
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="mx-auto max-w-editorial px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
        {/* Live Provider Status Bar */}
        {data && (
          <div className="mb-8 flex flex-wrap items-center justify-between gap-3 border-b border-rule pb-4">
            <div className="flex flex-wrap items-center gap-2">
              {data.providerStatuses.map((ps) => (
                <span
                  key={ps.name}
                  title={
                    ps.status === "rate_limited"
                      ? `${ps.name} rate-limited on the shared free tier. Add an optional API key in .env.local for dedicated quota.`
                      : ps.message || `${ps.count} results in ${ps.latencyMs}ms`
                  }
                  className={`inline-flex items-center gap-1.5 border px-2.5 py-1 font-mono text-[10px] ${
                    ps.status === "ok"
                      ? "border-teal/40 bg-teal-soft text-teal"
                      : ps.status === "unconfigured"
                        ? "border-rule bg-ledger text-ink-muted"
                        : "border-ochre/40 bg-ochre/10 text-ochre"
                  }`}
                >
                  {ps.status === "ok" ? (
                    <CheckCircle2 className="h-3 w-3" />
                  ) : (
                    <Clock className="h-3 w-3" />
                  )}
                  <span>{ps.name}</span>
                  {ps.status === "ok" && <span className="tabular-nums opacity-75">({ps.count})</span>}
                  {ps.status === "rate_limited" && <span>· limited</span>}
                  {ps.status === "timeout" && <span>· timeout</span>}
                  {ps.status === "error" && <span>· unavailable</span>}
                </span>
              ))}
            </div>
            <div className="flex items-center gap-3 font-mono text-[10px] text-ink-muted">
              <span>
                Grouping: <strong className="uppercase text-ink">{data.categorizationMethod}</strong>
              </span>
              <span>·</span>
              <span>{data.cached ? "Cached" : `${data.tookMs}ms`}</span>
              <button
                type="button"
                onClick={() => runSearch(activeQuery, true)}
                className="inline-flex items-center gap-1 text-vermilion hover:underline"
              >
                <RotateCw className="h-3 w-3" /> Refresh
              </button>
            </div>
          </div>
        )}

        {/* Loading state */}
        {loading && (
          <div className="border border-rule bg-plate p-12 text-center">
            <Loader2 className="mx-auto h-7 w-7 animate-spin text-vermilion" />
            <h2 className="mt-4 font-display text-2xl">Gathering from open scientific indices…</h2>
            <p className="mt-2 font-mono text-xs text-ink-muted">
              Querying OpenAlex · arXiv · Crossref · Semantic Scholar · Europe PMC · DOAJ → deduplicating → clustering approaches
            </p>
          </div>
        )}

        {/* Error state */}
        {!loading && error && (
          <div className="flex flex-col items-start gap-3 border border-vermilion bg-vermilion-soft p-6 text-sm text-[#f58aa6]">
            <div className="flex items-center gap-2 font-semibold">
              <AlertCircle className="h-4 w-4" />
              <span>Search could not complete</span>
            </div>
            <p>{error}</p>
            <button
              type="button"
              onClick={() => runSearch(activeQuery || inputQuery, true)}
              className="border border-ink bg-ink px-4 py-2 text-xs font-semibold text-paper"
            >
              Retry Search
            </button>
          </div>
        )}

        {/* Results */}
        {!loading && !error && data && (
          <div className="space-y-8">
            {/* Dynamic Approach Buckets */}
            {data.buckets.length > 0 && (
              <div>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="meta-label text-ink-muted">
                    Dynamic Sub-Approach Buckets ({data.buckets.length})
                  </span>
                  <span className="font-mono text-[10px] text-ink-muted">
                    Papers may belong to multiple buckets · uncertain entries go to Other / Unclassified
                  </span>
                </div>

                <div className="flex flex-wrap gap-2 pb-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedBucketSlug(null);
                      setVisibleCount(PAGE_SIZE);
                    }}
                    className={`relative border px-4 py-2 text-xs font-medium transition ${
                      selectedBucketSlug === null
                        ? "border-ink bg-ink text-paper"
                        : "border-rule bg-plate text-ink hover:border-ink"
                    }`}
                  >
                    All Approaches
                    <span className="ml-2 font-mono text-[10px] opacity-75 tabular-nums">
                      {data.totalCount}
                    </span>
                  </button>

                  {data.buckets.map((b) => {
                    const active = selectedBucketSlug === b.slug;
                    return (
                      <button
                        key={b.slug}
                        type="button"
                        onClick={() => {
                          setSelectedBucketSlug(b.slug);
                          setVisibleCount(PAGE_SIZE);
                        }}
                        className={`relative border px-3.5 py-2 text-xs font-medium transition ${
                          active
                            ? "bg-plate text-ink shadow-sm"
                            : "border-rule bg-plate text-ink-muted hover:border-ink hover:text-ink"
                        }`}
                        style={{
                          borderColor: active ? b.color : undefined,
                          borderTopWidth: active ? 3 : 1,
                        }}
                      >
                        <span className="inline-flex items-center gap-2">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: b.color }}
                          />
                          <span>{b.title}</span>
                          <span className="font-mono text-[10px] tabular-nums opacity-75">
                            {b.paperCount}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>

                {activeBucket && (
                  <motion.div
                    key={activeBucket.slug}
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-3 border-l-4 bg-ledger px-4 py-3 text-xs"
                    style={{ borderColor: activeBucket.color }}
                  >
                    <strong className="text-ink">{activeBucket.title}</strong>
                    <span className="mx-2 text-ink-muted">·</span>
                    <span className="text-ink-muted">{activeBucket.description}</span>
                  </motion.div>
                )}
              </div>
            )}

            {/* Publication Timeline & Keywords */}
            {data.insights.timeline.length > 1 && (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                <div className="lg:col-span-8">
                  <ResearchTimeline
                    points={data.insights.timeline}
                    activeYear={yearFilter}
                    onSelectYear={(y) => {
                      setYearFilter(y);
                      setVisibleCount(PAGE_SIZE);
                    }}
                  />
                </div>
                <div className="border border-rule bg-plate p-4 sm:p-5 lg:col-span-4">
                  <span className="meta-label text-ink-muted">Recurring Concepts</span>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {data.insights.topKeywords.length > 0 ? (
                      data.insights.topKeywords.map((kw) => (
                        <button
                          key={kw}
                          type="button"
                          onClick={() => router.push(`/research?q=${encodeURIComponent(kw)}`)}
                          className="border border-rule bg-ledger px-2 py-1 font-mono text-[11px] text-ink transition hover:border-ink hover:text-vermilion"
                        >
                          {kw}
                        </button>
                      ))
                    ) : (
                      <p className="text-xs text-ink-muted">No recurring concepts extracted.</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Toolbar: Count, Filters Toggle, Sort, Batch Export */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-y border-ink py-3">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="font-mono font-semibold tabular-nums text-ink">
                  Showing {visiblePapers.length} of {filteredPapers.length}
                </span>
                <button
                  type="button"
                  onClick={() => setShowFilters((v) => !v)}
                  className={`inline-flex items-center gap-1.5 border px-2.5 py-1.5 font-mono text-[11px] transition ${
                    showFilters
                      ? "border-ink bg-ink text-paper"
                      : "border-rule bg-plate text-ink hover:border-ink"
                  }`}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  Filters
                </button>
                <label className="inline-flex cursor-pointer items-center gap-1.5 font-mono text-[11px] text-ink">
                  <input
                    type="checkbox"
                    checked={oaOnly}
                    onChange={(e) => setOaOnly(e.target.checked)}
                    className="accent-teal"
                  />
                  Open Access only
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  aria-label="Sort papers"
                  className="border border-rule bg-plate px-2.5 py-1.5 font-mono text-[11px] text-ink"
                >
                  <option value="relevance">Sort: Relevance</option>
                  <option value="citations">Sort: Most Cited</option>
                  <option value="newest">Sort: Newest First</option>
                </select>
                <button
                  type="button"
                  onClick={() => handleBatchExport("bibtex")}
                  disabled={filteredPapers.length === 0}
                  className="inline-flex items-center gap-1 border border-rule bg-plate px-2.5 py-1.5 font-mono text-[11px] text-ink hover:border-ink disabled:opacity-40"
                >
                  <Download className="h-3 w-3" /> Export .bib
                </button>
              </div>
            </div>

            {/* Expandable Filter Panel */}
            {showFilters && (
              <div className="grid grid-cols-1 gap-4 border border-rule bg-ledger p-4 sm:grid-cols-3">
                <label className="block">
                  <span className="meta-label mb-1 block text-[10px] text-ink-muted">Source</span>
                  <select
                    value={sourceFilter}
                    onChange={(e) => setSourceFilter(e.target.value)}
                    className="w-full border border-rule bg-plate px-2.5 py-2 font-mono text-xs text-ink"
                  >
                    <option value="all">All Sources</option>
                    {availableSources.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="meta-label mb-1 block text-[10px] text-ink-muted">Author contains</span>
                  <input
                    type="text"
                    value={authorFilter}
                    onChange={(e) => setAuthorFilter(e.target.value)}
                    placeholder="e.g. Vaswani, Redmon…"
                    className="w-full border border-rule bg-plate px-2.5 py-2 text-xs text-ink focus:border-ink focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="meta-label mb-1 block text-[10px] text-ink-muted">From year</span>
                  <input
                    type="number"
                    min={1950}
                    max={2030}
                    value={minYear}
                    onChange={(e) => setMinYear(e.target.value)}
                    placeholder="e.g. 2020"
                    className="w-full border border-rule bg-plate px-2.5 py-2 font-mono text-xs text-ink focus:border-ink focus:outline-none"
                  />
                </label>
              </div>
            )}

            {/* Paper Ledger List */}
            {visiblePapers.length === 0 ? (
              <div className="border border-dashed border-ink bg-plate p-12 text-center">
                <Info className="mx-auto mb-2 h-6 w-6 text-ink-muted" />
                <h3 className="font-display text-2xl">No papers match these filters</h3>
                <p className="mt-1 text-xs text-ink-muted">
                  Try clearing your bucket, source, author, or year filter.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedBucketSlug(null);
                    setSourceFilter("all");
                    setAuthorFilter("");
                    setMinYear("");
                    setYearFilter(null);
                    setOaOnly(false);
                  }}
                  className="mt-4 border border-ink bg-ink px-4 py-2 text-xs font-semibold text-paper"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="border-x border-t border-rule">
                {visiblePapers.map((paper, idx) => (
                  <PaperCardEditorial
                    key={paper.id}
                    paper={paper}
                    index={idx}
                    onViewInApp={(p) => setReaderPaper(p)}
                    onShowSummary={(p) => setSummaryPaper(p)}
                    onToggleSave={toggleSavePaper}
                    onToggleCompare={toggleComparePaper}
                    onDatasetJump={(name) =>
                      router.push(`/datasets?q=${encodeURIComponent(name)}`)
                    }
                    isSaved={savedPaperIds.has(paper.id)}
                    isCompared={comparedIds.has(paper.id)}
                  />
                ))}
              </div>
            )}

            {/* Load More */}
            {filteredPapers.length > visibleCount && (
              <div className="pt-2 text-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                  className="btn-wipe border border-ink bg-plate px-8 py-3 font-mono text-xs font-semibold uppercase tracking-widest text-ink transition hover:text-paper"
                >
                  Load More ({filteredPapers.length - visibleCount} remaining)
                </button>
              </div>
            )}
          </div>
        )}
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
