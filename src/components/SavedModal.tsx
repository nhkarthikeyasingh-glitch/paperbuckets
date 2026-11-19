"use client";

import React, { useState, useEffect } from "react";
import { PaperItem, SavedPaperRecord, SearchHistoryItem } from "@/lib/types";
import {
  X,
  Bookmark,
  History,
  Trash2,
  ExternalLink,
  BookOpen,
  Calendar,
  Layers,
  Search,
  Loader2,
} from "lucide-react";

interface SavedModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenInApp: (paper: PaperItem) => void;
  onSelectQuery: (query: string) => void;
}

export default function SavedModal({ isOpen, onClose, onOpenInApp, onSelectQuery }: SavedModalProps) {
  const [tab, setTab] = useState<"saved" | "history">("saved");
  const [loading, setLoading] = useState(false);
  const [savedPapers, setSavedPapers] = useState<SavedPaperRecord[]>([]);
  const [searchHistory, setSearchHistory] = useState<SearchHistoryItem[]>([]);

  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [savedRes, histRes] = await Promise.all([
        fetch("/api/user/saved"),
        fetch("/api/user/history"),
      ]);

      if (savedRes.ok) {
        const sData = await savedRes.json();
        setSavedPapers(sData.papers || []);
      }
      if (histRes.ok) {
        const hData = await histRes.json();
        setSearchHistory(hData.history || []);
      }
    } catch (e) {
      console.warn("Failed to load user library data:", e);
    } finally {
      setLoading(false);
    }
  };

  const handleDeletePaper = async (paperId: string) => {
    try {
      const res = await fetch(`/api/user/saved?paperId=${encodeURIComponent(paperId)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setSavedPapers((prev) => prev.filter((p) => p.paperId !== paperId));
      }
    } catch (e) {
      console.warn("Delete paper error:", e);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-150">
      <div className="relative flex h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-800 bg-[#0f172a] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-[#0c1222] px-6 py-4">
          <div className="flex items-center space-x-2">
            <Bookmark className="h-5 w-5 text-blue-400" />
            <h2 className="text-base font-bold text-white">My Research Library</h2>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tab switcher */}
        <div className="flex border-b border-slate-800 bg-[#090d16] px-6">
          <button
            onClick={() => setTab("saved")}
            className={`flex items-center space-x-2 border-b-2 py-3 px-3 text-xs font-semibold transition ${
              tab === "saved"
                ? "border-blue-500 text-blue-400"
                : "border-transparent text-slate-400 hover:text-white"
            }`}
          >
            <Bookmark className="h-4 w-4" />
            <span>Saved Buckets & Papers ({savedPapers.length})</span>
          </button>

          <button
            onClick={() => setTab("history")}
            className={`flex items-center space-x-2 border-b-2 py-3 px-3 text-xs font-semibold transition ${
              tab === "history"
                ? "border-blue-500 text-blue-400"
                : "border-transparent text-slate-400 hover:text-white"
            }`}
          >
            <History className="h-4 w-4" />
            <span>Search History ({searchHistory.length})</span>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 space-y-2">
              <Loader2 className="h-7 w-7 animate-spin text-blue-500" />
              <p className="text-xs text-slate-400">Loading your saved research...</p>
            </div>
          ) : tab === "saved" ? (
            savedPapers.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <Bookmark className="h-10 w-10 text-slate-600 mb-2" />
                <p className="text-sm font-semibold text-slate-300">No saved papers yet</p>
                <p className="text-xs text-slate-500 mt-1 max-w-sm">
                  Click the bookmark icon on any paper card during your research to organize them here.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {savedPapers.map((sp) => (
                  <div
                    key={sp.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-4 transition hover:border-slate-700"
                  >
                    <div className="space-y-1 max-w-xl">
                      <div className="flex items-center space-x-2">
                        <span className="rounded bg-blue-500/10 px-2 py-0.5 text-[10px] font-semibold text-blue-400 border border-blue-500/20">
                          {sp.category}
                        </span>
                        <span className="text-[11px] text-slate-400">{sp.year}</span>
                      </div>
                      <h4
                        onClick={() => {
                          onClose();
                          onOpenInApp({
                            id: sp.paperId,
                            title: sp.title,
                            authors: sp.authors ? sp.authors.split(", ") : [],
                            year: sp.year,
                            venue: sp.venue,
                            doi: sp.doi,
                            url: sp.url,
                            pdfUrl: sp.pdfUrl,
                            abstract: "Full abstract in record.",
                            citationCount: 0,
                            sources: ["Library"],
                            category: sp.category,
                            categorySlug: "saved",
                            categoryColor: "#3b82f6",
                            openAccess: Boolean(sp.pdfUrl),
                            isOpenAccessPdf: Boolean(sp.pdfUrl),
                          });
                        }}
                        className="cursor-pointer text-sm font-bold text-slate-200 hover:text-blue-400 transition"
                      >
                        {sp.title}
                      </h4>
                      <p className="text-xs text-slate-400 truncate">{sp.authors} • {sp.venue}</p>
                    </div>

                    <div className="flex items-center space-x-2 shrink-0">
                      <button
                        onClick={() => {
                          onClose();
                          onOpenInApp({
                            id: sp.paperId,
                            title: sp.title,
                            authors: sp.authors ? sp.authors.split(", ") : [],
                            year: sp.year,
                            venue: sp.venue,
                            doi: sp.doi,
                            url: sp.url,
                            pdfUrl: sp.pdfUrl,
                            abstract: "Full abstract in record.",
                            citationCount: 0,
                            sources: ["Library"],
                            category: sp.category,
                            categorySlug: "saved",
                            categoryColor: "#3b82f6",
                            openAccess: Boolean(sp.pdfUrl),
                            isOpenAccessPdf: Boolean(sp.pdfUrl),
                          });
                        }}
                        className="rounded-lg bg-blue-600/90 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-600 transition flex items-center space-x-1"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>Read</span>
                      </button>

                      <a
                        href={sp.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg bg-slate-800 p-2 text-slate-400 hover:text-white transition"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>

                      <button
                        onClick={() => handleDeletePaper(sp.paperId)}
                        className="rounded-lg p-2 text-slate-500 hover:bg-rose-500/10 hover:text-rose-400 transition"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : (
            searchHistory.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <History className="h-10 w-10 text-slate-600 mb-2" />
                <p className="text-sm font-semibold text-slate-300">No search history yet</p>
                <p className="text-xs text-slate-500 mt-1">Your recent research searches will be logged here.</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {searchHistory.map((h) => (
                  <div
                    key={h.id}
                    onClick={() => {
                      onClose();
                      onSelectQuery(h.query);
                    }}
                    className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 transition hover:border-slate-700 hover:bg-slate-800/50"
                  >
                    <div className="flex items-center space-x-3">
                      <Search className="h-4 w-4 text-blue-400" />
                      <div>
                        <span className="text-sm font-semibold text-slate-200">{h.query}</span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {h.categories.slice(0, 3).map((c) => (
                            <span key={c} className="rounded bg-slate-800 px-1.5 py-0.2 text-[10px] text-slate-400">
                              {c}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                    <span className="text-xs text-slate-400 font-mono">
                      {h.resultCount} papers
                    </span>
                  </div>
                ))}
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
