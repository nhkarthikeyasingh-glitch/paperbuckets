"use client";

import React, { useState, useEffect } from "react";
import { PaperItem, PaperSummary } from "@/lib/types";
import {
  X,
  Sparkles,
  Zap,
  Target,
  Wrench,
  TrendingUp,
  Database,
  Copy,
  Check,
  BookOpen,
  ExternalLink,
  Loader2,
} from "lucide-react";

interface SummaryModalProps {
  paper: PaperItem | null;
  onClose: () => void;
  onOpenInApp: (paper: PaperItem) => void;
}

export default function SummaryModal({ paper, onClose, onOpenInApp }: SummaryModalProps) {
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState<PaperSummary | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (paper) {
      loadSummary(paper);
    }
  }, [paper]);

  const loadSummary = async (p: PaperItem) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/paper/summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paperId: p.id,
          title: p.title,
          abstract: p.abstract,
          venue: p.venue,
          category: p.category,
        }),
      });

      if (!res.ok) {
        throw new Error("Failed to load structured summary");
      }

      const data: PaperSummary = await res.json();
      setSummary(data);
    } catch (err: any) {
      setError(err.message || "Failed to load summary");
    } finally {
      setLoading(false);
    }
  };

  if (!paper) return null;

  const handleCopy = () => {
    if (!summary) return;
    const text = `PAPER SUMMARY: ${paper.title}
1. CORE PROBLEM:
${summary.problem}

2. APPROACH / METHOD:
${summary.approach}

3. KEY FINDINGS / TAKEAWAYS:
${summary.findings}

Source: PaperBuckets Research Hub`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-150">
      <div className="relative w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-800 bg-[#0f172a] shadow-2xl">
        {/* Top Gradient Banner */}
        <div className="h-1.5 w-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />

        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-800 p-5 sm:p-6 bg-[#0c1222]">
          <div className="pr-6">
            <div className="flex items-center space-x-2 mb-1.5">
              <span className="flex items-center space-x-1 rounded-md bg-indigo-500/10 px-2 py-0.5 text-[10px] font-bold tracking-wider text-indigo-400 border border-indigo-500/20 uppercase">
                <Sparkles className="h-3 w-3 mr-1" />
                Structured Research Synthesis
              </span>
              {summary?.cached && (
                <span className="flex items-center space-x-1 rounded-md bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-400 border border-emerald-500/20">
                  <Database className="h-3 w-3 mr-1" />
                  SQLite Cached (&lt;1ms)
                </span>
              )}
            </div>
            <h2 className="text-base sm:text-lg font-bold text-white leading-snug">
              {paper.title}
            </h2>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 space-y-4">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 space-y-3">
              <Loader2 className="h-8 w-8 animate-spin text-indigo-400" />
              <p className="text-xs text-slate-400">Distilling Core Problem, Approach, and Takeaways...</p>
            </div>
          ) : error ? (
            <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-xs text-rose-300">
              {error}
            </div>
          ) : summary ? (
            <div className="space-y-4">
              {/* 1. Core Problem */}
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 transition hover:border-slate-700">
                <div className="flex items-center space-x-2 text-rose-400 font-bold text-xs uppercase tracking-wider mb-1.5">
                  <Target className="h-4 w-4" />
                  <span>1. Core Problem & Bottleneck</span>
                </div>
                <p className="text-sm leading-relaxed text-slate-200">
                  {summary.problem}
                </p>
              </div>

              {/* 2. Approach / Method */}
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 transition hover:border-slate-700">
                <div className="flex items-center space-x-2 text-blue-400 font-bold text-xs uppercase tracking-wider mb-1.5">
                  <Wrench className="h-4 w-4" />
                  <span>2. Approach & Method Applied</span>
                </div>
                <p className="text-sm leading-relaxed text-slate-200">
                  {summary.approach}
                </p>
              </div>

              {/* 3. Key Findings & Takeaways */}
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 transition hover:border-slate-700">
                <div className="flex items-center space-x-2 text-emerald-400 font-bold text-xs uppercase tracking-wider mb-1.5">
                  <TrendingUp className="h-4 w-4" />
                  <span>3. Key Findings & Empirical Takeaways</span>
                </div>
                <p className="text-sm leading-relaxed text-slate-200">
                  {summary.findings}
                </p>
              </div>
            </div>
          ) : null}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 bg-[#090d16] px-5 py-3.5 sm:px-6">
          <button
            onClick={handleCopy}
            disabled={!summary}
            className="flex items-center space-x-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-700 hover:text-white transition disabled:opacity-40"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? "Copied Summary" : "Copy to Clipboard"}</span>
          </button>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => {
                onClose();
                onOpenInApp(paper);
              }}
              className="flex items-center space-x-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-md shadow-blue-600/30 hover:bg-blue-500 transition"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Open In-App Reader</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
