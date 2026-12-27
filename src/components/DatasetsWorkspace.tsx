"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Search,
  ExternalLink,
  Download,
  Bookmark,
  Check,
  Loader2,
  CheckCircle2,
  Clock,
  AlertCircle,
  Info,
} from "lucide-react";
import type { DatasetItem, DatasetSearchResponse } from "@/lib/types";
import { useApp } from "./AppProvider";
import DatasetDetailModal from "./DatasetDetailModal";

const DATASET_TOPICS = [
  "bone fracture",
  "brain mri",
  "battery",
  "object detection",
  "sentiment",
  "solar",
  "plant disease",
];

export default function DatasetsWorkspace() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { savedDatasetIds, toggleSaveDataset } = useApp();

  const urlQuery = searchParams.get("q") || "";
  const [inputQuery, setInputQuery] = useState(urlQuery || "bone fracture");
  const [activeQuery, setActiveQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<DatasetSearchResponse | null>(null);

  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [sourceFilter, setSourceFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [taskFilter, setTaskFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"relevance" | "updated" | "name">("relevance");
  const [detail, setDetail] = useState<DatasetItem | null>(null);

  const runSearch = useCallback(async (rawQ: string) => {
    const q = rawQ.trim();
    if (!q) return;
    setLoading(true);
    setError(null);
    setActiveQuery(q);
    setInputQuery(q);
    setSelectedCategoryId(null);
    setSourceFilter("all");
    try {
      const res = await fetch(`/api/datasets?q=${encodeURIComponent(q)}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Dataset search failed.");
      setData(json as DatasetSearchResponse);
    } catch (err: any) {
      setError(err.message || "Could not reach dataset repositories.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const init = urlQuery || "bone fracture";
    if (init !== activeQuery) runSearch(init);
  }, [urlQuery]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = inputQuery.trim();
    if (!q) return;
    router.push(`/datasets?q=${encodeURIComponent(q)}`);
    if (q === urlQuery) runSearch(q);
  };

  const filtered = useMemo(() => {
    if (!data) return [];
    let list = [...data.datasets];
    if (selectedCategoryId) list = list.filter((d) => d.categoryId === selectedCategoryId);
    if (sourceFilter !== "all") list = list.filter((d) => d.source === sourceFilter);
    if (typeFilter !== "all") list = list.filter((d) => d.dataType === typeFilter);
    if (taskFilter !== "all") list = list.filter((d) => d.mlTask === taskFilter);

    if (sortBy === "updated") {
      list.sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
    } else if (sortBy === "name") {
      list.sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [data, selectedCategoryId, sourceFilter, typeFilter, taskFilter, sortBy]);

  const sources = useMemo(
    () => (data ? Array.from(new Set(data.datasets.map((d) => d.source))) : []),
    [data]
  );

  return (
    <div className="bg-paper text-ink">
      {/* Masthead */}
      <section className="pb-grid-bg border-b border-rule bg-ledger/60">
        <div className="mx-auto max-w-editorial px-4 py-10 sm:px-6 lg:px-10">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <span className="meta-label text-teal">Dataset Observatory</span>
              <h1 className="display-chapter mt-2">
                {activeQuery ? (
                  <>
                    Archives for <em className="italic">“{activeQuery}”</em>
                  </>
                ) : (
                  "Discover ML & scientific datasets"
                )}
              </h1>
            </div>
            <p className="max-w-sm text-xs leading-relaxed text-ink-muted">
              Live queries across Hugging Face, OpenML, Zenodo, Figshare, and Harvard Dataverse.
              No invented entries or broken download mirrors.
            </p>
          </div>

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
                placeholder="Search datasets by topic, task, or domain…"
                className="w-full bg-transparent px-3 py-3.5 text-sm text-ink placeholder:text-ink-muted/70 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="btn-wipe inline-flex items-center justify-center gap-2 border-t border-ink bg-ink px-6 py-3.5 text-xs font-semibold uppercase tracking-widest text-paper transition sm:border-l sm:border-t-0 disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Search Archives"}
            </button>
          </form>

          <div className="mt-3.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px]">
            <span className="meta-label text-[9px] text-ink-muted">Explore:</span>
            {DATASET_TOPICS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => router.push(`/datasets?q=${encodeURIComponent(t)}`)}
                className={`font-mono transition hover:text-vermilion ${
                  activeQuery.toLowerCase() === t ? "text-vermilion underline underline-offset-4" : "text-ink-muted"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="mx-auto max-w-editorial px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
        {data && (
          <div className="mb-7 flex flex-wrap items-center justify-between gap-3 border-b border-rule pb-4">
            <div className="flex flex-wrap gap-2">
              {data.providerStatuses.map((ps) => (
                <span
                  key={ps.name}
                  className={`inline-flex items-center gap-1.5 border px-2.5 py-1 font-mono text-[10px] ${
                    ps.status === "ok"
                      ? "border-teal/40 bg-teal-soft text-teal"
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
            <span className="font-mono text-[10px] text-ink-muted">
              {data.cached ? "Cached" : `${data.tookMs}ms`}
            </span>
          </div>
        )}

        {loading && (
          <div className="border border-rule bg-plate p-12 text-center">
            <Loader2 className="mx-auto h-7 w-7 animate-spin text-teal" />
            <h2 className="mt-4 font-display text-2xl">Querying five open dataset archives…</h2>
          </div>
        )}

        {!loading && error && (
          <div className="flex items-start gap-2.5 border border-vermilion bg-vermilion-soft p-5 text-sm text-[#f58aa6]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {!loading && !error && data && (
          <div className="space-y-7">
            {/* Dynamic Categories */}
            {data.categories.length > 0 && (
              <div className="flex flex-wrap gap-2 pb-1">
                <button
                  type="button"
                  onClick={() => setSelectedCategoryId(null)}
                  className={`shrink-0 border px-4 py-2 text-xs font-medium transition ${
                    selectedCategoryId === null
                      ? "border-ink bg-ink text-paper"
                      : "border-rule bg-plate text-ink hover:border-ink"
                  }`}
                >
                  All Categories ({data.totalCount})
                </button>
                {data.categories.map((cat) => {
                  const active = selectedCategoryId === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategoryId(cat.id)}
                      className="shrink-0 border bg-plate px-4 py-2 text-xs font-medium text-ink transition hover:border-ink"
                      style={{
                        borderColor: active ? cat.color : undefined,
                        borderTopWidth: active ? 3 : 1,
                      }}
                    >
                      <span className="inline-flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: cat.color }} />
                        <span>{cat.title}</span>
                        <span className="font-mono text-[10px] opacity-70 tabular-nums">
                          {cat.datasetCount}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Filter & Sort Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-y border-ink py-3 text-xs">
              <span className="font-mono font-semibold tabular-nums">
                {filtered.length} datasets
              </span>
              <div className="flex flex-wrap gap-2">
                <select
                  value={sourceFilter}
                  onChange={(e) => setSourceFilter(e.target.value)}
                  className="border border-rule bg-plate px-2.5 py-1.5 font-mono text-[11px]"
                >
                  <option value="all">All Repositories</option>
                  {sources.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="border border-rule bg-plate px-2.5 py-1.5 font-mono text-[11px]"
                >
                  <option value="all">All Modalities</option>
                  <option value="Image">Image</option>
                  <option value="Text">Text</option>
                  <option value="Tabular">Tabular</option>
                  <option value="Time-Series">Time-Series</option>
                  <option value="Audio">Audio</option>
                  <option value="Multimodal">Multimodal</option>
                </select>
                <select
                  value={taskFilter}
                  onChange={(e) => setTaskFilter(e.target.value)}
                  className="border border-rule bg-plate px-2.5 py-1.5 font-mono text-[11px]"
                >
                  <option value="all">All Tasks</option>
                  <option value="Classification">Classification</option>
                  <option value="Object Detection">Object Detection</option>
                  <option value="Segmentation">Segmentation</option>
                  <option value="NLP">NLP</option>
                  <option value="Regression">Regression</option>
                  <option value="Forecasting">Forecasting</option>
                </select>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="border border-rule bg-plate px-2.5 py-1.5 font-mono text-[11px]"
                >
                  <option value="relevance">Sort: Relevance</option>
                  <option value="updated">Sort: Recently Updated</option>
                  <option value="name">Sort: A–Z</option>
                </select>
              </div>
            </div>

            {/* Dataset Ledger Grid */}
            {filtered.length === 0 ? (
              <div className="border border-dashed border-ink bg-plate p-12 text-center">
                <Info className="mx-auto mb-2 h-6 w-6 text-ink-muted" />
                <h3 className="font-display text-2xl">No datasets matched these filters</h3>
                <p className="mt-1 text-xs text-ink-muted">
                  Try widening your query or clearing filters.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 border-l border-t border-rule md:grid-cols-2">
                {filtered.map((ds) => {
                  const saved = savedDatasetIds.has(ds.id);
                  return (
                    <article
                      key={ds.id}
                      className="flex flex-col justify-between border-b border-r border-rule bg-plate p-6 transition-colors hover:bg-[#FAFAFA]"
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className="border px-2 py-0.5 font-mono text-[10px] font-medium"
                              style={{ borderColor: ds.categoryColor, color: ds.categoryColor }}
                            >
                              {ds.source}
                            </span>
                            <span className="bg-ledger px-2 py-0.5 font-mono text-[10px] text-ink-muted">
                              {ds.dataType} · {ds.mlTask}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleSaveDataset(ds)}
                            className={`inline-flex items-center gap-1 border px-2 py-1 font-mono text-[10px] ${
                              saved
                                ? "border-teal bg-teal-soft text-teal"
                                : "border-rule text-ink-muted hover:border-ink hover:text-ink"
                            }`}
                          >
                            {saved ? <Check className="h-3 w-3" /> : <Bookmark className="h-3 w-3" />}
                            {saved ? "Saved" : "Save"}
                          </button>
                        </div>

                        <h3
                          onClick={() => setDetail(ds)}
                          className="mt-3 cursor-pointer font-display text-2xl leading-snug text-ink transition hover:text-vermilion"
                        >
                          {ds.name}
                        </h3>

                        <p className="mt-1.5 font-mono text-[11px] text-ink-muted">
                          {ds.creator}
                          {ds.samplesCount ? ` · ${ds.samplesCount}` : ""}
                          {ds.size ? ` · ${ds.size}` : ""}
                          {ds.updatedAt ? ` · Updated ${ds.updatedAt}` : ""}
                        </p>

                        <p className="mt-3 text-[13px] leading-relaxed text-ink-muted">
                          {ds.description}
                        </p>

                        <div className="mt-3 flex flex-wrap gap-1.5 font-mono text-[10px] text-ink-muted">
                          <span className="border border-rule px-1.5 py-0.5">License: {ds.license}</span>
                          <span className="border border-rule px-1.5 py-0.5">
                            Format: {ds.fileFormats.join(", ")}
                          </span>
                        </div>
                      </div>

                      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-rule pt-4">
                        <a
                          href={ds.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 border border-rule bg-paper px-3 py-1.5 text-xs font-medium text-ink hover:border-ink"
                        >
                          <ExternalLink className="h-3.5 w-3.5" /> Open Repo
                        </a>
                        <button
                          type="button"
                          onClick={() => setDetail(ds)}
                          className="btn-wipe border border-ink bg-ink px-3.5 py-1.5 text-xs font-semibold text-paper transition"
                        >
                          Inspect Details
                        </button>
                        {ds.downloadUrl && (
                          <a
                            href={ds.downloadUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 border border-teal/40 bg-teal-soft px-3 py-1.5 text-xs font-medium text-teal hover:bg-teal hover:text-[var(--accent-contrast)]"
                          >
                            <Download className="h-3.5 w-3.5" /> Files
                          </a>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>

      <DatasetDetailModal
        dataset={detail}
        onClose={() => setDetail(null)}
        onToggleSave={toggleSaveDataset}
        isSaved={detail ? savedDatasetIds.has(detail.id) : false}
      />
    </div>
  );
}
