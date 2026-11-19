"use client";

import React, { useState, useEffect } from "react";
import { SearchHistoryItem } from "@/lib/types";
import {
  History,
  Search,
  BookOpen,
  Database,
  Trash2,
  Calendar,
  Layers,
  ArrowRight,
  Loader2,
} from "lucide-react";
import { NavTab } from "./Sidebar";

interface HistoryViewProps {
  onReopenPaperSearch: (query: string) => void;
  onReopenDatasetSearch: (query: string) => void;
  onNavigate: (tab: NavTab) => void;
  user: { id: string; email: string } | null;
  onOpenAuth: (mode: "login" | "signup") => void;
}

export default function HistoryView({
  onReopenPaperSearch,
  onReopenDatasetSearch,
  onNavigate,
  user,
  onOpenAuth,
}: HistoryViewProps) {
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<SearchHistoryItem[]>([]);
  const [activeFilter, setActiveFilter] = useState<"all" | "paper" | "dataset">("all");

  useEffect(() => {
    if (user) {
      loadHistory();
    }
  }, [user]);

  const loadHistory = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/user/history");
      if (res.ok) {
        const data = await res.json();
        setHistory(data.history || []);
      }
    } catch (e) {
      console.warn("Failed to load search history:", e);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteItem = async (id: string) => {
    try {
      const res = await fetch(`/api/user/history?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setHistory((prev) => prev.filter((h) => h.id !== id));
      }
    } catch (e) {
      console.warn("Delete history error:", e);
    }
  };

  const handleClearAll = async () => {
    if (!confirm("Are you sure you want to clear your entire search history?")) return;
    try {
      const res = await fetch("/api/user/history?clearAll=true", { method: "DELETE" });
      if (res.ok) {
        setHistory([]);
      }
    } catch (e) {
      console.warn("Clear history error:", e);
    }
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-slate-800 bg-[#0c1222] p-8 text-center my-16">
        <History className="mx-auto h-10 w-10 text-slate-500 mb-3" />
        <h2 className="text-lg font-bold text-white">Sign In to Save Your Research History</h2>
        <p className="mt-2 text-xs text-slate-400 leading-relaxed">
          Search history is automatically saved to your private account so you can revisit and re-execute prior research journeys.
        </p>
        <button
          onClick={() => onOpenAuth("login")}
          className="mt-5 rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white shadow hover:bg-blue-500 transition"
        >
          Sign In
        </button>
      </div>
    );
  }

  const filteredHistory = history.filter((h) => {
    if (activeFilter === "all") return true;
    return h.searchType === activeFilter;
  });

  return (
    <div className="mx-auto max-w-4xl space-y-6 py-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Research Search History</h1>
          <p className="text-xs text-slate-400 mt-1">
            Private log of your previous academic and dataset discovery sessions.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          {history.length > 0 && (
            <button
              onClick={handleClearAll}
              className="flex items-center space-x-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/20 transition"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear All</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex space-x-2 text-xs">
        <button
          onClick={() => setActiveFilter("all")}
          className={`rounded-lg px-3 py-1.5 font-medium transition ${
            activeFilter === "all" ? "bg-slate-800 text-white" : "text-slate-400 hover:text-white"
          }`}
        >
          All Activity ({history.length})
        </button>
        <button
          onClick={() => setActiveFilter("paper")}
          className={`rounded-lg px-3 py-1.5 font-medium transition ${
            activeFilter === "paper" ? "bg-blue-600/20 text-blue-400 border border-blue-500/30" : "text-slate-400 hover:text-white"
          }`}
        >
          Papers Only
        </button>
        <button
          onClick={() => setActiveFilter("dataset")}
          className={`rounded-lg px-3 py-1.5 font-medium transition ${
            activeFilter === "dataset" ? "bg-purple-600/20 text-purple-400 border border-purple-500/30" : "text-slate-400 hover:text-white"
          }`}
        >
          Datasets Only
        </button>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 space-y-2">
          <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
          <p className="text-xs text-slate-400">Loading your search logs...</p>
        </div>
      ) : filteredHistory.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 p-16 text-center">
          <History className="mx-auto h-10 w-10 text-slate-600 mb-2" />
          <h3 className="text-sm font-semibold text-slate-300">No search logs found</h3>
          <p className="mt-1 text-xs text-slate-500">
            Searches you make in Research Papers or Datasets will automatically show up here.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredHistory.map((h) => {
            const isPaper = h.searchType === "paper";
            const dateStr = new Date(h.createdAt).toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            });

            return (
              <div
                key={h.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#0c1222] p-4 hover:border-slate-700 transition"
              >
                <div
                  onClick={() => {
                    if (isPaper) {
                      onReopenPaperSearch(h.query);
                      onNavigate("papers");
                    } else {
                      onReopenDatasetSearch(h.query);
                      onNavigate("datasets");
                    }
                  }}
                  className="cursor-pointer space-y-1.5 max-w-xl group"
                >
                  <div className="flex items-center space-x-2">
                    <span
                      className={`inline-flex items-center space-x-1 rounded px-2 py-0.5 text-[10px] font-semibold border ${
                        isPaper
                          ? "bg-blue-500/10 text-blue-400 border-blue-500/20"
                          : "bg-purple-500/10 text-purple-300 border-purple-500/20"
                      }`}
                    >
                      {isPaper ? <BookOpen className="h-3 w-3 mr-1" /> : <Database className="h-3 w-3 mr-1" />}
                      <span>{isPaper ? "Paper Search" : "Dataset Search"}</span>
                    </span>
                    <span className="text-[11px] text-slate-500">{dateStr}</span>
                  </div>

                  <h4 className="text-sm font-bold text-slate-200 group-hover:text-blue-400 transition">
                    &quot;{h.query}&quot;
                  </h4>

                  {h.categories && h.categories.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {h.categories.slice(0, 4).map((c) => (
                        <span key={c} className="rounded bg-slate-900 px-1.5 py-0.5 text-[10px] text-slate-400 font-mono">
                          {c}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center space-x-2 shrink-0">
                  <span className="text-xs font-mono text-slate-400 mr-2">
                    {h.resultCount} results
                  </span>

                  <button
                    onClick={() => {
                      if (isPaper) {
                        onReopenPaperSearch(h.query);
                        onNavigate("papers");
                      } else {
                        onReopenDatasetSearch(h.query);
                        onNavigate("datasets");
                      }
                    }}
                    className="flex items-center space-x-1 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 hover:text-white transition"
                  >
                    <span>Re-run</span>
                    <ArrowRight className="h-3 w-3" />
                  </button>

                  <button
                    onClick={() => handleDeleteItem(h.id)}
                    className="rounded-lg p-2 text-slate-500 hover:bg-rose-500/10 hover:text-rose-400 transition"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
