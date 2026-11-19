"use client";

import React, { useState } from "react";
import { PaperItem } from "@/lib/types";
import {
  ExternalLink,
  BookOpen,
  Sparkles,
  Bookmark,
  Calendar,
  Building,
  Quote,
  FileText,
  Check,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

interface PaperCardProps {
  paper: PaperItem;
  onViewWeb: (paper: PaperItem) => void;
  onViewInApp: (paper: PaperItem) => void;
  onShowSummary: (paper: PaperItem) => void;
  onSavePaper: (paper: PaperItem) => void;
  isSaved?: boolean;
}

export default function PaperCard({
  paper,
  onViewWeb,
  onViewInApp,
  onShowSummary,
  onSavePaper,
  isSaved = false,
}: PaperCardProps) {
  const [expandedAbstract, setExpandedAbstract] = useState(false);

  const displayAbstract = paper.abstract || "No abstract text indexed.";
  const isAbstractLong = displayAbstract.length > 280;

  return (
    <div className="group relative flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#0c1222]/90 p-5 sm:p-6 transition-all duration-200 hover:border-slate-700 hover:bg-[#0f172a] hover:shadow-xl hover:shadow-blue-950/20">
      <div>
        {/* Top Meta Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex flex-wrap items-center gap-2">
            {/* Sub-approach Category Tag */}
            <span
              className="inline-flex items-center rounded-lg px-2.5 py-1 text-[11px] font-semibold tracking-wide border"
              style={{
                backgroundColor: `${paper.categoryColor}18`,
                color: paper.categoryColor,
                borderColor: `${paper.categoryColor}40`,
              }}
            >
              {paper.category}
            </span>

            {/* Open Access Badge */}
            {paper.openAccess && (
              <span className="inline-flex items-center rounded-md bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-400 border border-emerald-500/20">
                <FileText className="h-3 w-3 mr-1" />
                Open Access
              </span>
            )}

            {/* Sources Tag */}
            <div className="flex items-center space-x-1 text-[10px] text-slate-400 font-mono">
              {paper.sources.map((s) => (
                <span key={s} className="rounded bg-slate-800 px-1.5 py-0.5">
                  {s}
                </span>
              ))}
            </div>
          </div>

          {/* Bookmark Button */}
          <button
            onClick={() => onSavePaper(paper)}
            title={isSaved ? "Saved in your library" : "Save to library"}
            className={`rounded-lg p-1.5 transition ${
              isSaved
                ? "bg-blue-600/20 text-blue-400 border border-blue-500/30"
                : "text-slate-400 hover:bg-slate-800 hover:text-white"
            }`}
          >
            {isSaved ? <Check className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
          </button>
        </div>

        {/* Paper Title */}
        <h3
          onClick={() => onViewInApp(paper)}
          className="cursor-pointer text-base sm:text-lg font-bold leading-snug text-slate-100 transition-colors group-hover:text-blue-400"
        >
          {paper.title}
        </h3>

        {/* Authors & Venue */}
        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-400">
          <span className="truncate max-w-md font-medium text-slate-300">
            {paper.authors.slice(0, 3).join(", ")}
            {paper.authors.length > 3 ? ` et al.` : ""}
          </span>

          <div className="flex items-center space-x-1 text-slate-400">
            <Calendar className="h-3.5 w-3.5 text-slate-500" />
            <span>{paper.year}</span>
          </div>

          <div className="flex items-center space-x-1 text-slate-400 truncate max-w-xs">
            <Building className="h-3.5 w-3.5 text-slate-500 shrink-0" />
            <span className="truncate">{paper.venue}</span>
          </div>

          <div className="flex items-center space-x-1 text-slate-400">
            <Quote className="h-3 w-3 text-slate-500" />
            <span className="font-mono">{paper.citationCount} citations</span>
          </div>
        </div>

        {/* Abstract */}
        <div className="mt-3 text-xs text-slate-300/90 leading-relaxed">
          <p>
            {expandedAbstract || !isAbstractLong
              ? displayAbstract
              : `${displayAbstract.slice(0, 260)}...`}
          </p>
          {isAbstractLong && (
            <button
              onClick={() => setExpandedAbstract(!expandedAbstract)}
              className="mt-1 flex items-center space-x-1 text-[11px] font-semibold text-blue-400 hover:text-blue-300 transition"
            >
              <span>{expandedAbstract ? "Show less" : "Read full abstract"}</span>
              {expandedAbstract ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            </button>
          )}
        </div>
      </div>

      {/* 3 Core Action Options */}
      <div className="mt-5 pt-4 border-t border-slate-800/80 flex flex-wrap items-center gap-2">
        {/* Option 1: View Paper on Web */}
        <button
          onClick={() => onViewWeb(paper)}
          className="inline-flex items-center space-x-1.5 rounded-xl border border-slate-700 bg-slate-900/60 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition"
        >
          <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
          <span>View on Web</span>
        </button>

        {/* Option 2: View Paper (In-App) */}
        <button
          onClick={() => onViewInApp(paper)}
          className="inline-flex items-center space-x-1.5 rounded-xl bg-blue-600/90 px-3.5 py-2 text-xs font-semibold text-white shadow-sm shadow-blue-600/30 hover:bg-blue-600 transition"
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span>View In-App</span>
        </button>

        {/* Option 3: Show Summary */}
        <button
          onClick={() => onShowSummary(paper)}
          className="inline-flex items-center space-x-1.5 rounded-xl border border-indigo-500/40 bg-indigo-950/30 px-3.5 py-2 text-xs font-semibold text-indigo-300 hover:bg-indigo-900/50 hover:text-white transition"
        >
          <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
          <span>Show Summary</span>
        </button>
      </div>
    </div>
  );
}
