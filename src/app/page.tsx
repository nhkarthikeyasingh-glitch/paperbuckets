"use client";

import React, { useState, useEffect } from "react";
import Navbar from "@/components/Navbar";
import BucketTabs from "@/components/BucketTabs";
import PaperCard from "@/components/PaperCard";
import InAppReaderModal from "@/components/InAppReaderModal";
import SummaryModal from "@/components/SummaryModal";
import AuthModal from "@/components/AuthModal";
import SavedModal from "@/components/SavedModal";
import { PaperItem, SubApproachBucket, SearchResponse } from "@/lib/types";
import {
  Search,
  Sparkles,
  Layers,
  ArrowRight,
  Filter,
  SlidersHorizontal,
  FileCheck2,
  Database,
  Globe2,
  Cpu,
  Zap,
  Info,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from "lucide-react";

const SUGGESTED_QUERIES = [
  "solar car",
  "battery cooling",
  "wireless charging",
  "quantum computing",
  "solid state battery",
  "perovskite solar cells",
];

export default function HomePage() {
  // Query & Results
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [searchResponse, setSearchResponse] = useState<SearchResponse | null>(null);
  const [selectedBucketId, setSelectedBucketId] = useState<string | null>(null);

  // Filters & Sorting
  const [sortBy, setSortBy] = useState<"citations" | "year">("citations");
  const [filterOaOnly, setFilterOaOnly] = useState(false);

  // User & Modals
  const [currentUser, setCurrentUser] = useState<{ id: string; email: string } | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authInitialMode, setAuthInitialMode] = useState<"login" | "signup">("login");
  const [savedModalOpen, setSavedModalOpen] = useState(false);

  // Paper Action Modals
  const [readerPaper, setReaderPaper] = useState<PaperItem | null>(null);
  const [summaryPaper, setSummaryPaper] = useState<PaperItem | null>(null);

  // Saved papers state tracking
  const [savedPaperIds, setSavedPaperIds] = useState<Set<string>>(new Set());
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Check user session & load saved IDs on mount
  useEffect(() => {
    checkUser();
    // Default search for instant demonstration
    executeSearch("solar car");
  }, []);

  const checkUser = async () => {
    try {
      const res = await fetch("/api/auth/me");
      if (res.ok) {
        const data = await res.json();
        if (data.authenticated && data.user) {
          setCurrentUser(data.user);
          loadUserSavedIds();
        }
      }
    } catch {
      // ignore
    }
  };

  const loadUserSavedIds = async () => {
    try {
      const res = await fetch("/api/user/saved");
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.papers)) {
          const ids = new Set<string>(data.papers.map((p: any) => p.paper_id || p.paperId));
          setSavedPaperIds(ids);
        }
      }
    } catch {
      // ignore
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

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

  // 3 Action Handlers
  const handleViewWeb = (paper: PaperItem) => {
    window.open(paper.url, "_blank", "noopener,noreferrer");
  };

  const handleViewInApp = (paper: PaperItem) => {
    setReaderPaper(paper);
  };

  const handleShowSummary = (paper: PaperItem) => {
    setSummaryPaper(paper);
  };

  // Save paper action
  const handleSavePaper = async (paper: PaperItem) => {
    if (!currentUser) {
      setAuthInitialMode("signup");
      setAuthModalOpen(true);
      return;
    }

    try {
      const isAlreadySaved = savedPaperIds.has(paper.id);
      if (isAlreadySaved) {
        // Remove
        await fetch(`/api/user/saved?paperId=${encodeURIComponent(paper.id)}`, { method: "DELETE" });
        setSavedPaperIds((prev) => {
          const next = new Set(prev);
          next.delete(paper.id);
          return next;
        });
        showToast("Removed from saved papers");
      } else {
        // Save
        await fetch("/api/user/saved", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            paperId: paper.id,
            title: paper.title,
            authors: paper.authors,
            year: paper.year,
            venue: paper.venue,
            doi: paper.doi,
            url: paper.url,
            pdfUrl: paper.pdfUrl,
            category: paper.category,
          }),
        });
        setSavedPaperIds((prev) => new Set(prev).add(paper.id));
        showToast(`Saved to ${paper.category} bucket!`);
      }
    } catch {
      showToast("Could not update saved items");
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setCurrentUser(null);
    setSavedPaperIds(new Set());
    showToast("Signed out successfully");
  };

  // Filter & Sort papers
  let displayedPapers = searchResponse ? [...searchResponse.papers] : [];

  if (selectedBucketId && searchResponse) {
    const bucket = searchResponse.buckets.find((b) => b.id === selectedBucketId);
    if (bucket) {
      displayedPapers = displayedPapers.filter((p) => p.category === bucket.title);
    }
  }

  if (filterOaOnly) {
    displayedPapers = displayedPapers.filter((p) => p.openAccess);
  }

  displayedPapers.sort((a, b) => {
    if (sortBy === "citations") return b.citationCount - a.citationCount;
    return b.year - a.year;
  });

  return (
    <div className="min-h-screen flex flex-col bg-[#090d16]">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center space-x-2 rounded-xl border border-blue-500/30 bg-[#0f172a] px-4 py-3 text-xs font-semibold text-white shadow-2xl animate-in slide-in-from-bottom-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Global Navbar */}
      <Navbar
        user={currentUser}
        onOpenAuth={(mode) => {
          setAuthInitialMode(mode);
          setAuthModalOpen(true);
        }}
        onOpenSaved={() => setSavedModalOpen(true)}
        onLogout={handleLogout}
        onQuickSearch={(q) => {
          if (q) executeSearch(q);
          else {
            setQuery("");
            setSearchResponse(null);
          }
        }}
      />

      {/* Main Container */}
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* HERO RESEARCH SEARCH PANEL */}
        <div className="mx-auto max-w-3xl text-center mb-10">
          <div className="inline-flex items-center space-x-2 rounded-full border border-blue-500/20 bg-blue-500/10 px-3.5 py-1 text-xs font-semibold text-blue-400 mb-4">
            <Sparkles className="h-3.5 w-3.5 text-blue-400" />
            <span>Academic Multi-Source Gathering & Automatic Segregation</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
            Explore Any Topic In <br className="hidden sm:inline" />
            <span className="bg-gradient-to-r from-blue-400 via-indigo-400 to-cyan-300 bg-clip-text text-transparent">
              Structured Sub-Approach Buckets
            </span>
          </h1>

          <p className="mt-3.5 text-sm sm:text-base text-slate-400 max-w-2xl mx-auto leading-relaxed">
            PaperBuckets queries OpenAlex, arXiv, Semantic Scholar, and Crossref in parallel,
            automatically separates literature into distinct sub-approach methodologies, and delivers
            instant in-app viewing with cached structured summaries.
          </p>

          {/* Search Input Bar */}
          <form onSubmit={handleSearchSubmit} className="mt-7 relative max-w-2xl mx-auto">
            <div className="relative flex items-center">
              <Search className="absolute left-4 h-5 w-5 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search any field, e.g. 'solar car', 'battery cooling', 'wireless charging'..."
                className="w-full rounded-2xl border border-slate-700 bg-slate-900/90 pl-12 pr-32 py-4 text-sm sm:text-base text-white placeholder-slate-500 shadow-2xl focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
              <button
                type="submit"
                disabled={loading}
                className="absolute right-2.5 flex items-center space-x-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-md shadow-blue-600/30 hover:bg-blue-500 transition disabled:opacity-50"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <span>Research</span>
                    <ArrowRight className="h-4 w-4 hidden sm:inline" />
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Suggested Hot Queries */}
          <div className="mt-3.5 flex flex-wrap items-center justify-center gap-1.5 text-xs text-slate-400">
            <span className="font-medium text-slate-400">Popular topics:</span>
            {SUGGESTED_QUERIES.map((sq) => (
              <button
                key={sq}
                onClick={() => executeSearch(sq)}
                className="rounded-lg border border-slate-800 bg-slate-900/60 px-2.5 py-1 text-slate-300 hover:border-slate-700 hover:text-white transition"
              >
                {sq}
              </button>
            ))}
          </div>

          {/* Federated Sources Banner */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-[11px] text-slate-400">
            <span className="flex items-center space-x-1">
              <Database className="h-3 w-3 text-blue-400" />
              <span>Federated OpenAlex (250M+ Works)</span>
            </span>
            <span>•</span>
            <span className="flex items-center space-x-1">
              <FileCheck2 className="h-3 w-3 text-amber-400" />
              <span>arXiv Preprints</span>
            </span>
            <span>•</span>
            <span className="flex items-center space-x-1">
              <Cpu className="h-3 w-3 text-emerald-400" />
              <span>Semantic Scholar</span>
            </span>
            <span>•</span>
            <span className="flex items-center space-x-1">
              <Globe2 className="h-3 w-3 text-purple-400" />
              <span>Crossref DOIs</span>
            </span>
          </div>
        </div>

        {/* LOADING STATE */}
        {loading && (
          <div className="mx-auto max-w-xl rounded-2xl border border-slate-800 bg-[#0f172a] p-8 text-center my-12">
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-blue-500 mb-3" />
            <h3 className="text-sm font-bold text-white">Aggregating Multi-Source Literature...</h3>
            <p className="mt-1 text-xs text-slate-400">
              Querying open scientific APIs, deduplicating records, and segregating into sub-approach buckets.
            </p>
          </div>
        )}

        {/* RESULTS SECTION */}
        {!loading && searchResponse && (
          <div className="space-y-6">
            {/* Approach Buckets Tabs */}
            <BucketTabs
              buckets={searchResponse.buckets}
              selectedBucketId={selectedBucketId}
              totalPaperCount={searchResponse.totalCount}
              onSelectBucket={(id) => setSelectedBucketId(id)}
            />

            {/* Controls Bar (Filter, Sort, Count) */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
              <div className="flex items-center space-x-2 text-xs text-slate-400">
                <span className="font-bold text-white text-sm">
                  {displayedPapers.length} Papers
                </span>
                <span>•</span>
                <span>Gathered in {searchResponse.tookMs}ms</span>
              </div>

              <div className="flex items-center space-x-3 text-xs">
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

            {/* Papers Grid */}
            {displayedPapers.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-800 p-12 text-center">
                <Info className="mx-auto h-8 w-8 text-slate-600 mb-2" />
                <h4 className="text-sm font-semibold text-slate-300">No papers matched the active filter</h4>
                <p className="mt-1 text-xs text-slate-500">
                  Try disabling the Open Access filter or selecting &quot;All Approaches&quot;.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {displayedPapers.map((paper) => (
                  <PaperCard
                    key={paper.id}
                    paper={paper}
                    onViewWeb={handleViewWeb}
                    onViewInApp={handleViewInApp}
                    onShowSummary={handleShowSummary}
                    onSavePaper={handleSavePaper}
                    isSaved={savedPaperIds.has(paper.id)}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Informational Research Architecture Footer */}
        <section className="mt-20 rounded-2xl border border-slate-800/80 bg-[#0c1222]/60 p-6 sm:p-8">
          <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-blue-400 mb-2">
            <Layers className="h-4 w-4" />
            <span>Why PaperBuckets Approach Segregation Matters</span>
          </div>

          <h2 className="text-lg sm:text-xl font-bold text-white mb-2">
            Beyond Generic Search: Engineering Clarity By Technological Sub-Approaches
          </h2>

          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed max-w-4xl">
            When researchers and engineers tackle multifaceted topics like <em>&quot;solar car&quot;</em> or <em>&quot;battery cooling&quot;</em>,
            traditional search engines dump thousands of disjointed papers into a flat list. PaperBuckets dynamically clusters
            literature into orthogonal technological pillars (such as <strong>Powertrain Inverters</strong>, <strong>Photovoltaic Thermal Conversion</strong>,
            or <strong>Carbon Composite Aerodynamics</strong>), allowing investigators to immediately drill down into the exact
            sub-approach they need.
          </p>

          <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-slate-800/80 pt-6 text-xs text-slate-300">
            <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-4">
              <span className="font-bold text-blue-400 block mb-1">1. View Paper on Web</span>
              <p className="text-slate-400">
                Direct, transparent redirection to the official DOI or publisher landing page in a fresh tab.
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-4">
              <span className="font-bold text-blue-400 block mb-1">2. View Paper In-App</span>
              <p className="text-slate-400">
                Distraction-free scientific reading experience with full abstracts, metadata, and embedded open-access PDFs.
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-4">
              <span className="font-bold text-blue-400 block mb-1">3. Show Summary</span>
              <p className="text-slate-400">
                Fast 3-point synthesis (Core Problem, Approach, Key Findings) with SQLite caching for sub-millisecond repeat views.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800 bg-[#070b14] py-8 text-center text-xs text-slate-500">
        <div className="mx-auto max-w-7xl px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>© 2026 PaperBuckets. Free and open access for global research.</p>
          <div className="flex items-center space-x-4">
            <a href="/sitemap.xml" className="hover:text-slate-400 transition">Sitemap</a>
            <a href="/robots.txt" className="hover:text-slate-400 transition">Robots.txt</a>
            <span>Built with Next.js 15, Node.js SQLite &amp; Tailwind CSS</span>
          </div>
        </div>
      </footer>

      {/* In-App Reader Modal */}
      <InAppReaderModal
        paper={readerPaper}
        onClose={() => setReaderPaper(null)}
        onShowSummary={(p) => {
          setReaderPaper(null);
          setSummaryPaper(p);
        }}
        onSavePaper={handleSavePaper}
        isSaved={readerPaper ? savedPaperIds.has(readerPaper.id) : false}
      />

      {/* Structured Summary Modal */}
      <SummaryModal
        paper={summaryPaper}
        onClose={() => setSummaryPaper(null)}
        onOpenInApp={(p) => {
          setSummaryPaper(null);
          setReaderPaper(p);
        }}
      />

      {/* Authentication Modal */}
      <AuthModal
        isOpen={authModalOpen}
        initialMode={authInitialMode}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={(u) => {
          setCurrentUser(u);
          loadUserSavedIds();
          showToast(`Welcome back, ${u.email}!`);
        }}
      />

      {/* User Saved Buckets Library Modal */}
      <SavedModal
        isOpen={savedModalOpen}
        onClose={() => setSavedModalOpen(false)}
        onOpenInApp={(p) => setReaderPaper(p)}
        onSelectQuery={(q) => executeSearch(q)}
      />
    </div>
  );
}
