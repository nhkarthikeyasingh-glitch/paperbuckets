"use client";

import React from "react";
import {
  Search,
  BookOpen,
  Database,
  Brain,
  Sparkles,
  ExternalLink,
  ArrowRight,
  TrendingUp,
  Layers,
  FileSpreadsheet,
  Globe2,
} from "lucide-react";
import { NavTab } from "./Sidebar";

interface HomeViewProps {
  onNavigate: (tab: NavTab) => void;
  onSearchPapers: (query: string) => void;
  onSearchDatasets: (query: string) => void;
  recentSearches: { query: string; type: "paper" | "dataset"; count: number }[];
}

export default function HomeView({
  onNavigate,
  onSearchPapers,
  onSearchDatasets,
  recentSearches,
}: HomeViewProps) {
  const [paperInput, setPaperInput] = React.useState("");
  const [datasetInput, setDatasetInput] = React.useState("");

  const handlePaperSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (paperInput.trim()) {
      onSearchPapers(paperInput.trim());
      onNavigate("papers");
    }
  };

  const handleDatasetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (datasetInput.trim()) {
      onSearchDatasets(datasetInput.trim());
      onNavigate("datasets");
    }
  };

  const quickPaperTopics = ["solar car", "battery cooling", "wireless charging", "bone fracture detection", "quantum computing"];
  const quickDatasetTopics = ["bone fracture", "mri brain", "battery impedance", "plant pathology", "autonomous vehicle"];

  return (
    <div className="mx-auto max-w-6xl space-y-10 py-6 sm:py-8">
      {/* Hero Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-br from-[#0f172a] via-[#090d16] to-[#0d1424] p-6 sm:p-10 shadow-2xl">
        <div className="absolute right-0 top-0 -mt-10 -mr-10 h-72 w-72 rounded-full bg-blue-600/10 blur-3xl pointer-events-none" />
        <div className="absolute left-1/2 bottom-0 -mb-10 h-64 w-64 rounded-full bg-purple-600/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center space-x-2 rounded-full border border-blue-500/20 bg-blue-500/10 px-3.5 py-1 text-xs font-semibold text-blue-400 mb-4">
            <Sparkles className="h-3.5 w-3.5 text-blue-400" />
            <span>AI-Assisted Scientific Research &amp; Dataset Platform</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
            Discover Research Literature <br className="hidden sm:inline" />
            <span className="bg-gradient-to-r from-blue-400 via-indigo-300 to-purple-400 bg-clip-text text-transparent">
              &amp; Machine Learning Datasets
            </span>
          </h1>

          <p className="mt-4 text-sm sm:text-base text-slate-300 leading-relaxed">
            PaperBuckets unifies multi-source academic publications with real ML dataset repositories.
            Search any scientific domain to automatically segregate approaches into interactive research buckets,
            review in-depth 14-section explanations, and discover benchmark datasets for your projects.
          </p>
        </div>
      </div>

      {/* Dual Search Quick Panels */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Panel 1: Research Papers Discovery */}
        <div className="rounded-2xl border border-slate-800 bg-[#0c1222]/90 p-6 flex flex-col justify-between hover:border-blue-500/40 transition">
          <div>
            <div className="flex items-center space-x-2 text-blue-400 font-bold text-xs uppercase tracking-wider mb-2">
              <BookOpen className="h-4 w-4" />
              <span>Academic Research Discovery</span>
            </div>
            <h2 className="text-xl font-bold text-white mb-1.5">
              Search Scientific Papers
            </h2>
            <p className="text-xs text-slate-400 mb-4">
              Queries OpenAlex (250M+ works), arXiv, Semantic Scholar, and Crossref with automatic approach segregation.
            </p>

            <form onSubmit={handlePaperSubmit} className="relative">
              <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={paperInput}
                onChange={(e) => setPaperInput(e.target.value)}
                placeholder="e.g. 'solar car', 'battery cooling', 'wireless charging'..."
                className="w-full rounded-xl border border-slate-700 bg-slate-900/90 pl-10 pr-24 py-3 text-xs sm:text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
              />
              <button
                type="submit"
                className="absolute right-1.5 top-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-500 transition"
              >
                Search
              </button>
            </form>

            <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] text-slate-400">
              <span className="text-slate-500">Popular:</span>
              {quickPaperTopics.map((t) => (
                <button
                  key={t}
                  onClick={() => {
                    onSearchPapers(t);
                    onNavigate("papers");
                  }}
                  className="rounded-md bg-slate-900 px-2 py-0.5 text-slate-300 hover:text-white hover:bg-slate-800 transition"
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={() => onNavigate("papers")}
            className="mt-6 flex items-center justify-between border-t border-slate-800 pt-3 text-xs font-semibold text-blue-400 hover:text-blue-300 transition"
          >
            <span>Explore Research Workspace</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {/* Panel 2: Datasets Discovery */}
        <div className="rounded-2xl border border-slate-800 bg-[#0c1222]/90 p-6 flex flex-col justify-between hover:border-purple-500/40 transition">
          <div>
            <div className="flex items-center space-x-2 text-purple-400 font-bold text-xs uppercase tracking-wider mb-2">
              <Database className="h-4 w-4" />
              <span>Machine Learning Datasets</span>
            </div>
            <h2 className="text-xl font-bold text-white mb-1.5">
              Search ML/DL Repositories
            </h2>
            <p className="text-xs text-slate-400 mb-4">
              Find datasets across Hugging Face, OpenML, Zenodo, and Kaggle with ML suitability and modality analysis.
            </p>

            <form onSubmit={handleDatasetSubmit} className="relative">
              <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={datasetInput}
                onChange={(e) => setDatasetInput(e.target.value)}
                placeholder="e.g. 'bone fracture', 'mri brain', 'battery impedance'..."
                className="w-full rounded-xl border border-slate-700 bg-slate-900/90 pl-10 pr-24 py-3 text-xs sm:text-sm text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none"
              />
              <button
                type="submit"
                className="absolute right-1.5 top-1.5 rounded-lg bg-purple-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-purple-500 transition"
              >
                Search
              </button>
            </form>

            <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] text-slate-400">
              <span className="text-slate-500">Popular:</span>
              {quickDatasetTopics.map((t) => (
                <button
                  key={t}
                  onClick={() => {
                    onSearchDatasets(t);
                    onNavigate("datasets");
                  }}
                  className="rounded-md bg-slate-900 px-2 py-0.5 text-slate-300 hover:text-white hover:bg-slate-800 transition"
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={() => onNavigate("datasets")}
            className="mt-6 flex items-center justify-between border-t border-slate-800 pt-3 text-xs font-semibold text-purple-400 hover:text-purple-300 transition"
          >
            <span>Explore Datasets Workspace</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Feature Pillar Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 text-xs">
        <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-4">
          <div className="flex items-center space-x-2 text-blue-400 font-bold mb-1.5">
            <Layers className="h-4 w-4" />
            <span>Dynamic Sub-Approach Buckets</span>
          </div>
          <p className="text-slate-400 leading-relaxed">
            Automatically isolates methodologies like Powertrains, Solar PV MPPT, and Aerodynamics into dedicated clickable buckets.
          </p>
        </div>

        <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-4">
          <div className="flex items-center space-x-2 text-indigo-400 font-bold mb-1.5">
            <Sparkles className="h-4 w-4" />
            <span>Detailed 14-Section Summaries</span>
          </div>
          <p className="text-slate-400 leading-relaxed">
            In-depth academic breakdowns covering Problem Statement, Step-by-Step Methodology, Results, and Limitations.
          </p>
        </div>

        <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-4">
          <div className="flex items-center space-x-2 text-purple-400 font-bold mb-1.5">
            <Brain className="h-4 w-4" />
            <span>Paper &amp; Dataset Linkages</span>
          </div>
          <p className="text-slate-400 leading-relaxed">
            Connects scientific research papers with real benchmark datasets for reproducible machine learning research.
          </p>
        </div>
      </div>
    </div>
  );
}
