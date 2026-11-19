"use client";

import React, { useState, useEffect } from "react";
import { PaperItem } from "@/lib/types";
import {
  X,
  ExternalLink,
  Download,
  Maximize2,
  FileText,
  Calendar,
  Building,
  Quote,
  ShieldCheck,
  Sparkles,
  Bookmark,
  Check,
  AlertTriangle,
  Globe,
  Loader2,
} from "lucide-react";

interface InAppReaderModalProps {
  paper: PaperItem | null;
  onClose: () => void;
  onShowSummary: (paper: PaperItem) => void;
  onSavePaper: (paper: PaperItem) => void;
  isSaved?: boolean;
}

export default function InAppReaderModal({
  paper,
  onClose,
  onShowSummary,
  onSavePaper,
  isSaved = false,
}: InAppReaderModalProps) {
  const [activeTab, setActiveTab] = useState<"metadata" | "pdf">("metadata");
  const [inspecting, setInspecting] = useState(false);
  const [inspectedDetails, setInspectedDetails] = useState<any>(null);

  // If paper has PDF, default to PDF tab, otherwise metadata
  useEffect(() => {
    if (paper) {
      if (paper.pdfUrl) {
        setActiveTab("pdf");
      } else {
        setActiveTab("metadata");
      }
      loadInspection(paper);
    }
  }, [paper]);

  const loadInspection = async (p: PaperItem) => {
    setInspecting(true);
    setInspectedDetails(null);
    try {
      const res = await fetch("/api/paper/inspect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paperId: p.id, url: p.url }),
      });
      if (res.ok) {
        const data = await res.json();
        setInspectedDetails(data);
      }
    } catch (e) {
      console.warn("Page inspect failed:", e);
    } finally {
      setInspecting(false);
    }
  };

  if (!paper) return null;

  const pdfLink = paper.pdfUrl || inspectedDetails?.detectedPdfUrl;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-150">
      <div className="relative flex h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-800 bg-[#0c1222] shadow-2xl">
        {/* Top App Reader Bar */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-[#090d16] px-4 py-3 sm:px-6">
          <div className="flex items-center space-x-3 overflow-hidden">
            <span
              className="inline-flex shrink-0 items-center rounded-lg px-2.5 py-1 text-xs font-semibold"
              style={{
                backgroundColor: `${paper.categoryColor}20`,
                color: paper.categoryColor,
              }}
            >
              {paper.category}
            </span>
            <h2 className="truncate text-sm sm:text-base font-bold text-slate-100 max-w-lg">
              {paper.title}
            </h2>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => onSavePaper(paper)}
              className={`flex items-center space-x-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                isSaved
                  ? "bg-blue-600/20 text-blue-400 border border-blue-500/30"
                  : "bg-slate-800 text-slate-300 hover:text-white"
              }`}
            >
              {isSaved ? <Check className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{isSaved ? "Saved" : "Save"}</span>
            </button>

            <button
              onClick={() => onShowSummary(paper)}
              className="flex items-center space-x-1.5 rounded-lg border border-indigo-500/40 bg-indigo-950/40 px-3 py-1.5 text-xs font-semibold text-indigo-300 hover:bg-indigo-900/50 transition"
            >
              <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
              <span className="hidden sm:inline">Show Summary</span>
            </button>

            <a
              href={paper.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center space-x-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-700 hover:text-white transition"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Open Web</span>
            </a>

            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* View Switcher Tabs */}
        <div className="flex items-center border-b border-slate-800/80 bg-[#0b101e] px-4 sm:px-6">
          <button
            onClick={() => setActiveTab("metadata")}
            className={`flex items-center space-x-2 border-b-2 py-3 px-3 text-xs font-semibold transition ${
              activeTab === "metadata"
                ? "border-blue-500 text-blue-400"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <FileText className="h-4 w-4" />
            <span>Full Metadata & Inspected Details</span>
          </button>

          <button
            onClick={() => setActiveTab("pdf")}
            className={`flex items-center space-x-2 border-b-2 py-3 px-3 text-xs font-semibold transition ${
              activeTab === "pdf"
                ? "border-blue-500 text-blue-400"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <FileText className="h-4 w-4" />
            <span>Open-Access PDF Viewer</span>
            {pdfLink && (
              <span className="ml-1 rounded-full bg-emerald-500/20 px-1.5 py-0.2 text-[9px] text-emerald-300">
                Available
              </span>
            )}
          </button>
        </div>

        {/* Reader Body Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {activeTab === "metadata" ? (
            <div className="mx-auto max-w-4xl space-y-6">
              {/* Title & Core Details Card */}
              <div className="rounded-xl border border-slate-800 bg-[#0f172a] p-5 sm:p-6">
                <h1 className="text-xl sm:text-2xl font-bold leading-snug text-white">
                  {paper.title}
                </h1>

                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 border-y border-slate-800 py-3.5 text-xs">
                  <div>
                    <span className="text-slate-500 uppercase font-bold text-[10px] tracking-wider block">
                      Authors
                    </span>
                    <span className="text-slate-200 font-medium">{paper.authors.join(", ")}</span>
                  </div>

                  <div>
                    <span className="text-slate-500 uppercase font-bold text-[10px] tracking-wider block">
                      Venue / Journal
                    </span>
                    <span className="text-slate-200 font-medium">{paper.venue}</span>
                  </div>

                  <div>
                    <span className="text-slate-500 uppercase font-bold text-[10px] tracking-wider block">
                      Year / Citations
                    </span>
                    <span className="text-slate-200 font-medium">
                      {paper.year} • {paper.citationCount} citations
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-500 uppercase font-bold text-[10px] tracking-wider block">
                      DOI Reference
                    </span>
                    {paper.doi ? (
                      <a
                        href={`https://doi.org/${paper.doi}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-400 hover:underline font-mono truncate block"
                      >
                        {paper.doi}
                      </a>
                    ) : (
                      <span className="text-slate-400 font-mono">Unassigned DOI</span>
                    )}
                  </div>
                </div>

                {/* Abstract Section */}
                <div className="mt-5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Full Scientific Abstract
                  </h4>
                  <div className="rounded-lg bg-slate-900/90 p-4 border border-slate-800/80 text-sm leading-relaxed text-slate-200">
                    {paper.abstract}
                  </div>
                </div>

                {/* Key Concepts / Insights */}
                {paper.keyInsights && paper.keyInsights.length > 0 && (
                  <div className="mt-4">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                      Indexed Concepts & Keywords
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {paper.keyInsights.map((k) => (
                        <span
                          key={k}
                          className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs text-slate-300 font-mono"
                        >
                          #{k}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Page Inspector Card */}
              <div className="rounded-xl border border-slate-800 bg-[#0f172a] p-5">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-2">
                    <Globe className="h-4 w-4 text-cyan-400" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                      Live Server & Gateway Inspection
                    </h3>
                  </div>
                  {inspecting && (
                    <div className="flex items-center space-x-1.5 text-xs text-slate-400">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Inspecting gateway...</span>
                    </div>
                  )}
                </div>

                {inspectedDetails ? (
                  <div className="space-y-3 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div className="rounded-lg bg-slate-900/60 p-2.5 border border-slate-800">
                        <span className="text-slate-500 block text-[10px]">Gateway Status</span>
                        <span
                          className={`font-mono font-bold ${
                            inspectedDetails.accessible ? "text-emerald-400" : "text-amber-400"
                          }`}
                        >
                          {inspectedDetails.statusCode ? `HTTP ${inspectedDetails.statusCode}` : "Protected"}
                        </span>
                      </div>
                      <div className="rounded-lg bg-slate-900/60 p-2.5 border border-slate-800">
                        <span className="text-slate-500 block text-[10px]">Server Architecture</span>
                        <span className="font-mono text-slate-300">
                          {inspectedDetails.serverType || "Academic Cloud Gateway"}
                        </span>
                      </div>
                      <div className="rounded-lg bg-slate-900/60 p-2.5 border border-slate-800">
                        <span className="text-slate-500 block text-[10px]">Direct PDF Stream</span>
                        <span className="font-mono text-cyan-300">
                          {inspectedDetails.detectedPdfUrl ? "Open-Access Detected" : "Publisher Paywall / Form"}
                        </span>
                      </div>
                    </div>

                    <div className="rounded-lg bg-slate-900/40 p-3 border border-slate-800 text-slate-300">
                      <span className="text-slate-500 block text-[10px] mb-1">Extracted Portal Description</span>
                      <p className="italic text-slate-400">{inspectedDetails.metaDescription}</p>
                    </div>
                  </div>
                ) : (
                  <div className="text-xs text-slate-500">
                    Inspecting server headers and open-access metadata...
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Open-Access PDF View Tab */
            <div className="h-full flex flex-col">
              {pdfLink ? (
                <div className="flex-1 flex flex-col rounded-xl border border-slate-800 overflow-hidden bg-slate-950">
                  <div className="flex items-center justify-between bg-slate-900/90 px-4 py-2 border-b border-slate-800 text-xs">
                    <div className="flex items-center space-x-2 text-emerald-400">
                      <ShieldCheck className="h-4 w-4" />
                      <span className="font-semibold">Open Access PDF Document Stream</span>
                    </div>
                    <div className="flex items-center space-x-3">
                      <a
                        href={pdfLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center space-x-1.5 text-blue-400 hover:text-blue-300 transition"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Download PDF</span>
                      </a>
                    </div>
                  </div>

                  {/* Embedded Iframe */}
                  <iframe
                    src={pdfLink}
                    title={paper.title}
                    className="w-full flex-1 border-0 bg-white"
                  />
                </div>
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 p-8 text-center max-w-lg mx-auto">
                  <div className="rounded-full bg-amber-500/10 p-3 text-amber-400 mb-3">
                    <AlertTriangle className="h-6 w-6" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-200">
                    Publisher Direct PDF Restricted
                  </h3>
                  <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                    This publication is indexed under a subscription journal or requires institution login.
                    You can access the official publisher portal directly via the web button below:
                  </p>
                  <a
                    href={paper.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex items-center space-x-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 transition"
                  >
                    <ExternalLink className="h-4 w-4" />
                    <span>Open Publisher Page on Web</span>
                  </a>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
