"use client";

import React, { useState, useEffect } from "react";
import { DatasetItem, DatasetCategory, DatasetSearchResponse } from "@/lib/types";
import DatasetCard from "./DatasetCard";
import DatasetDetailModal from "./DatasetDetailModal";
import {
  Search,
  Database,
  Brain,
  SlidersHorizontal,
  FileSpreadsheet,
  Download,
  ExternalLink,
  Layers,
  Sparkles,
  Info,
  Loader2,
} from "lucide-react";

interface DatasetsViewProps {
  initialQuery?: string;
  onSaveDataset: (dataset: DatasetItem) => void;
  savedDatasetIds: Set<string>;
  onNavigateToPaperSearch?: (topic: string) => void;
}

export default function DatasetsView({
  initialQuery = "bone fracture",
  onSaveDataset,
  savedDatasetIds,
  onNavigateToPaperSearch,
}: DatasetsViewProps) {
  const [query, setQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [searchResponse, setSearchResponse] = useState<DatasetSearchResponse | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  // Filters
  const [filterType, setFilterType] = useState<string>("all");
  const [filterTask, setFilterTask] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"relevance" | "name">("relevance");

  // Detail Modal
  const [selectedDataset, setSelectedDataset] = useState<DatasetItem | null>(null);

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
    setSelectedCategory(null);

    try {
      const res = await fetch(`/api/datasets?q=${encodeURIComponent(q)}`);
      if (res.ok) {
        const data: DatasetSearchResponse = await res.json();
        setSearchResponse(data);
      }
    } catch (e) {
      console.warn("Dataset search failed:", e);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeSearch(query);
  };

  const popularDatasetTopics = [
    "bone fracture",
    "brain mri",
    "battery cooling",
    "solar vehicle",
    "plant disease",
    "object detection",
    "sentiment analysis",
  ];

  // Filter & Sort
  let displayed = searchResponse ? [...searchResponse.datasets] : [];

  if (selectedCategory && searchResponse) {
    const cat = searchResponse.categories.find((c) => c.id === selectedCategory);
    if (cat) {
      displayed = displayed.filter((d) => d.category === cat.title);
    }
  }

  if (filterType !== "all") {
    displayed = displayed.filter((d) => d.dataType.toLowerCase() === filterType.toLowerCase());
  }

  if (filterTask !== "all") {
    displayed = displayed.filter((d) => d.mlTask.toLowerCase() === filterTask.toLowerCase());
  }

  if (sortBy === "name") {
    displayed.sort((a, b) => a.name.localeCompare(b.name));
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 py-6">
      {/* Top Search Header */}
      <div className="text-center max-w-3xl mx-auto">
        <div className="inline-flex items-center space-x-2 rounded-full border border-purple-500/20 bg-purple-500/10 px-3.5 py-1 text-xs font-semibold text-purple-300 mb-3">
          <Database className="h-3.5 w-3.5 text-purple-400" />
          <span>Multi-Repository Dataset Discovery (Hugging Face, OpenML, Zenodo, Kaggle)</span>
        </div>

        <h1 className="text-2xl sm:text-4xl font-extrabold text-white">
          Discover Machine Learning Datasets
        </h1>
        <p className="mt-2 text-xs sm:text-sm text-slate-400">
          Search real open-access ML benchmarks, medical imaging archives, and scientific data with architecture suitability breakdowns.
        </p>

        {/* Search Bar */}
        <form onSubmit={handleSearchSubmit} className="mt-6 relative max-w-2xl mx-auto">
          <Search className="absolute left-4 top-3.5 h-5 w-5 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search dataset topic, e.g. 'bone fracture', 'solar car telemetry', 'brain mri'..."
            className="w-full rounded-2xl border border-slate-700 bg-slate-900/90 pl-12 pr-32 py-3.5 text-xs sm:text-sm text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none focus:ring-1 focus:ring-purple-500"
          />
          <button
            type="submit"
            disabled={loading}
            className="absolute right-2 top-2 rounded-xl bg-purple-600 px-4 py-2 text-xs font-semibold text-white shadow hover:bg-purple-500 transition disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Search Datasets"}
          </button>
        </form>

        {/* Topic suggestions */}
        <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5 text-xs text-slate-400">
          <span className="text-slate-500">Popular:</span>
          {popularDatasetTopics.map((t) => (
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
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-purple-400 mb-3" />
          <h3 className="text-sm font-bold text-white">Querying Dataset Repositories...</h3>
          <p className="mt-1 text-xs text-slate-400">
            Searching Hugging Face, OpenML, Zenodo, and curated academic archives.
          </p>
        </div>
      )}

      {/* Results Workspace */}
      {!loading && searchResponse && (
        <div className="space-y-6">
          {/* Dynamic Dataset Categories */}
          {searchResponse.categories.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Dynamic Modality &amp; Task Categories
                </span>
                <span className="text-xs text-slate-500">
                  {searchResponse.categories.length} clusters identified
                </span>
              </div>

              <div className="flex space-x-2 overflow-x-auto pb-2 scrollbar-thin">
                <button
                  onClick={() => setSelectedCategory(null)}
                  className={`flex shrink-0 items-center space-x-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition border ${
                    selectedCategory === null
                      ? "bg-purple-600 text-white border-purple-500 shadow-md shadow-purple-600/30"
                      : "bg-slate-900/80 text-slate-300 border-slate-800 hover:text-white"
                  }`}
                >
                  <Layers className="h-3.5 w-3.5" />
                  <span>All Categories ({searchResponse.totalCount})</span>
                </button>

                {searchResponse.categories.map((cat) => {
                  const active = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`flex shrink-0 items-center space-x-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition border ${
                        active
                          ? "bg-slate-800 text-white shadow"
                          : "bg-slate-900/80 text-slate-300 border-slate-800 hover:text-white"
                      }`}
                      style={{
                        borderColor: active ? cat.color : undefined,
                      }}
                    >
                      <span>{cat.title}</span>
                      <span
                        className="rounded-full px-1.5 py-0.2 text-[10px] font-mono font-bold"
                        style={{ backgroundColor: `${cat.color}25`, color: cat.color }}
                      >
                        {cat.datasetCount}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Controls Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
            <div className="flex items-center space-x-2 text-xs text-slate-400">
              <span className="font-bold text-white text-sm">
                {displayed.length} Datasets Available
              </span>
              <span>•</span>
              <span>Found in {searchResponse.tookMs}ms across 4 repositories</span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              {/* Data Type Filter */}
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-slate-200 focus:outline-none"
              >
                <option value="all">All Modalities</option>
                <option value="image">Image Data</option>
                <option value="text">Text / NLP</option>
                <option value="tabular">Tabular</option>
                <option value="time-series">Time-Series</option>
              </select>

              {/* ML Task Filter */}
              <select
                value={filterTask}
                onChange={(e) => setFilterTask(e.target.value)}
                className="rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-slate-200 focus:outline-none"
              >
                <option value="all">All ML Tasks</option>
                <option value="classification">Classification</option>
                <option value="object detection">Object Detection</option>
                <option value="regression">Regression</option>
                <option value="nlp">NLP</option>
                <option value="forecasting">Forecasting</option>
              </select>

              {/* Sort Filter */}
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-slate-200 focus:outline-none"
              >
                <option value="relevance">Most Relevant</option>
                <option value="name">Alphabetical</option>
              </select>
            </div>
          </div>

          {/* Dataset Grid */}
          {displayed.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-800 p-12 text-center">
              <Info className="mx-auto h-8 w-8 text-slate-600 mb-2" />
              <h4 className="text-sm font-semibold text-slate-300">No datasets matched this filter</h4>
              <p className="mt-1 text-xs text-slate-500">
                Try selecting &quot;All Modalities&quot; or clearing your task filter.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {displayed.map((dataset) => (
                <DatasetCard
                  key={dataset.id}
                  dataset={dataset}
                  onOpenDetails={(d) => setSelectedDataset(d)}
                  onSaveDataset={onSaveDataset}
                  isSaved={savedDatasetIds.has(dataset.id)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Dataset Details Modal */}
      <DatasetDetailModal
        dataset={selectedDataset}
        onClose={() => setSelectedDataset(null)}
        onSaveDataset={onSaveDataset}
        isSaved={selectedDataset ? savedDatasetIds.has(selectedDataset.id) : false}
      />
    </div>
  );
}
