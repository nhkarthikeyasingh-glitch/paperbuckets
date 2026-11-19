"use client";

import React, { useState, useEffect } from "react";
import { PaperItem, SubApproachBucket, SearchResponse, DatasetItem } from "@/lib/types";
import BucketTabs from "./BucketTabs";
import PaperCard from "./PaperCard";
import InAppReaderModal from "./InAppReaderModal";
import SummaryModal from "./SummaryModal";
import {
  Search,
  Sparkles,
  ExternalLink,
  SlidersHorizontal,
  FileCheck2,
  Database,
  Globe2,
  Cpu,
  Layers,
  Info,
  Loader2,
} from "lucide-react";

interface PapersViewProps {
  initialQuery?: string;
  onSavePaper: (paper: PaperItem) => void;
  savedPaperIds: Set<string>;
  onNavigateToDatasetSearch?: (datasetQuery: string) => void;
}

export default function PapersView({
  initialQuery = "solar car",
  onSavePaper,
  savedPaperIds,
  onNavigateToDatasetSearch,
}: PapersViewProps) {
  const [query, setQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [searchResponse, setSearchResponse] = useState<SearchResponse | null>(null);
  const [selectedBucketId, setSelectedBucketId] = useState<string | null>(null);

  // Filters & Sorting
  const [sortBy, setSortBy] = useState<"citations" | "year">("citations");
  const [filterOaOnly, setFilterOaOnly] = useState(false);

  // Modals
  const [readerPaper, setReaderPaper] = useState<PaperItem | null>(null);
  const [summaryPaper, setSummaryPaper] = useState<PaperItem | null>(null);

  useEffect(() => {
    if (initialQuery) {
      executeSearch(initialQuery);
    }
  }, []);

  const executeSearch = async (targetQuery: string) => {
    const q = targetQuery.trim();
    if (!q) return;

    setLoading(true);
    setQuery(q);
    setSelectedBucketId(null);

    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
      if (res.ok) {
        const data: SearchResponse = await res.json();
        setSearchResponse(data);
      }
    } catch (e) {
      console.warn("Search failed:", e);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeSearch(query);
  };

  const popularTopics = [
    "solar car",
    "battery cooling",
    "wireless charging",
    "bone fracture detection",
    "quantum computing",
    "solid state battery",
  ];

  // Filtering & Sorting
  let displayed = searchResponse ? [...searchResponse.papers] : [];

  if (selectedBucketId && searchResponse) {
    const bucket = searchResponse.buckets.find((b) => b.id === selectedBucketId);
    if (bucket) {
      displayed = displayed.filter((p) => p.category === bucket.title);
    }
  }

  if (filterOaOnly) {
    displayed = displayed.filter((p) => p.openAccess);
  }

  displayed.sort((a, b) => {
    if (sortBy === "citations") return b.citationCount - a.citationCount;
    return b.year - a.year;
  });

  return (
    <div className="mx-auto max-w-6xl space-y-8 py-6">
      {/* Search Header */}
      <div className="text-center max-w-3xl mx-auto">
        <div className="inline-flex items-center space-x-2 rounded-full border border-blue-500/20 bg-blue-500/10 px-3.5 py-1 text-xs font-semibold text-blue-400 mb-3">
          <Sparkles className="h-3.5 w-3.5 text-blue-400" />
          <span>Multi-Source Literature Gathering &amp; Sub-Approach Segregation</span>
        </div>

        <h1 className="text-2xl sm:text-4xl font-extrabold text-white">
          Scientific Research Papers
        </h1>
        <p className="mt-2 text-xs sm:text-sm text-slate-400">
          Query OpenAlex, arXiv, Semantic Scholar, and Crossref in parallel with automatic categorization and 14-section summaries.
        </p>

        {/* Search Bar */}
        <form onSubmit={handleSearchSubmit} className="mt-6 relative max-w-2xl mx-auto">
          <Search className="absolute left-4 top-3.5 h-5 w-5 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search any field, e.g. 'solar car', 'battery cooling', 'wireless charging'..."
            className="w-full rounded-2xl border border-slate-700 bg-slate-900/90 pl-12 pr-32 py-3.5 text-xs sm:text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          <button
            type="submit"
            disabled={loading}
            className="absolute right-2 top-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow hover:bg-blue-500 transition disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Research Topic"}
          </button>
        </form>

        {/* Topic suggestions */}
        <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5 text-xs text-slate-400">
          <span className="text-slate-500">Popular:</span>
          {popularTopics.map((t) => (
            <button
              key={t}
              onClick={() => executeSearch(t)}
              className="rounded-md border border-slate-800 bg-slate-900/80 px-2 py-0.5 text-slate-300 hover:text-white hover:border-slate-700 transition"
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="mx-auto max-w-md rounded-2xl border border-slate-800 bg-[#0f172a] p-8 text-center my-10">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-blue-500 mb-3" />
          <h3 className="text-sm font-bold text-white">Federating Multi-Source Research...</h3>
          <p className="mt-1 text-xs text-slate-400">
            Deduplicating DOIs, reconstructing abstracts, and clustering into dynamic buckets.
          </p>
        </div>
      )}

      {/* Results Workspace */}
      {!loading && searchResponse && (
        <div className="space-y-6">
          {/* Approach Segregation Bucket Tabs */}
          <BucketTabs
            buckets={searchResponse.buckets}
            selectedBucketId={selectedBucketId}
            totalPaperCount={searchResponse.totalCount}
            onSelectBucket={(id) => setSelectedBucketId(id)}
          />

          {/* Action Bar (Count, Google Scholar external link, Sort & Filters) */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span className="font-bold text-white text-sm">
                {displayed.length} Papers
              </span>
              <span>•</span>
              <span>Gathered in {searchResponse.tookMs}ms</span>
              <span>•</span>
              {/* Google Scholar External Option */}
              <a
                href={searchResponse.googleScholarUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center space-x-1 text-blue-400 hover:text-blue-300 bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/20 font-medium transition"
              >
                <span>Search Google Scholar</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>

            <div className="flex items-center space-x-2 text-xs">
              {/* Open Access Toggle */}
              <button
                onClick={() => setFilterOaOnly(!filterOaOnly)}
                className={`flex items-center space-x-1.5 rounded-lg px-2.5 py-1.5 transition border ${
                  filterOaOnly
                    ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
                    : "bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200"
                }`}
              >
                <FileCheck2 className="h-3.5 w-3.5" />
                <span>Open Access Only</span>
              </button>

              {/* Sort selector */}
              <div className="flex items-center space-x-1.5 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-300">
                <SlidersHorizontal className="h-3.5 w-3.5 text-slate-500" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="bg-transparent text-xs text-slate-200 focus:outline-none cursor-pointer"
                >
                  <option value="citations" className="bg-slate-900">Highest Citations</option>
                  <option value="year" className="bg-slate-900">Most Recent Year</option>
                </select>
              </div>
            </div>
          </div>

          {/* Paper Cards Grid */}
          {displayed.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-800 p-12 text-center">
              <Info className="mx-auto h-8 w-8 text-slate-600 mb-2" />
              <h4 className="text-sm font-semibold text-slate-300">No papers matched this filter</h4>
              <p className="mt-1 text-xs text-slate-500">
                Try selecting &quot;All Approaches&quot; or disabling the Open Access filter.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {displayed.map((paper) => (
                <div key={paper.id} className="space-y-1">
                  <PaperCard
                    paper={paper}
                    onViewWeb={(p) => window.open(p.url, "_blank", "noopener,noreferrer")}
                    onViewInApp={(p) => setReaderPaper(p)}
                    onShowSummary={(p) => setSummaryPaper(p)}
                    onSavePaper={onSavePaper}
                    isSaved={savedPaperIds.has(paper.id)}
                  />

                  {/* Connected Datasets Indicator if paper links to datasets */}
                  {paper.associatedDatasets && paper.associatedDatasets.length > 0 && (
                    <div className="mx-2 flex items-center space-x-2 text-[11px] text-purple-300 bg-purple-950/20 px-3 py-1.5 rounded-lg border border-purple-500/20">
                      <span className="font-semibold">Associated Datasets:</span>
                      <div className="flex flex-wrap gap-1">
                        {paper.associatedDatasets.map((ds) => (
                          <button
                            key={ds}
                            onClick={() => onNavigateToDatasetSearch && onNavigateToDatasetSearch(ds)}
                            className="rounded bg-purple-900/60 hover:bg-purple-800 text-white px-2 py-0.5 text-[10px] font-mono transition"
                          >
                            {ds} →
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* In-App Reader Modal */}
      <InAppReaderModal
        paper={readerPaper}
        onClose={() => setReaderPaper(null)}
        onShowSummary={(p) => {
          setReaderPaper(null);
          setSummaryPaper(p);
        }}
        onSavePaper={onSavePaper}
        isSaved={readerPaper ? savedPaperIds.has(readerPaper.id) : false}
      />

      {/* 14-Section Detailed Summary Modal */}
      <SummaryModal
        paper={summaryPaper}
        onClose={() => setSummaryPaper(null)}
        onOpenInApp={(p) => {
          setSummaryPaper(null);
          setReaderPaper(p);
        }}
      />
    </div>
  );
}
