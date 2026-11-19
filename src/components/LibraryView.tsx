"use client";

import React, { useState, useEffect } from "react";
import { PaperItem, SavedPaperRecord, SavedDatasetRecord, DatasetItem } from "@/lib/types";
import {
  Bookmark,
  BookOpen,
  Database,
  ExternalLink,
  Trash2,
  Calendar,
  Sparkles,
  Download,
  Brain,
  FileSpreadsheet,
  Loader2,
} from "lucide-react";

interface LibraryViewProps {
  onOpenPaperInApp: (paper: PaperItem) => void;
  onOpenPaperSummary: (paper: PaperItem) => void;
  onOpenDatasetDetails: (dataset: DatasetItem) => void;
  user: { id: string; email: string } | null;
  onOpenAuth: (mode: "login" | "signup") => void;
}

export default function LibraryView({
  onOpenPaperInApp,
  onOpenPaperSummary,
  onOpenDatasetDetails,
  user,
  onOpenAuth,
}: LibraryViewProps) {
  const [activeTab, setActiveTab] = useState<"papers" | "datasets">("papers");
  const [loading, setLoading] = useState(false);
  const [savedPapers, setSavedPapers] = useState<SavedPaperRecord[]>([]);
  const [savedDatasets, setSavedDatasets] = useState<SavedDatasetRecord[]>([]);

  useEffect(() => {
    if (user) {
      loadLibraryData();
    }
  }, [user]);

  const loadLibraryData = async () => {
    setLoading(true);
    try {
      const [papersRes, datasetsRes] = await Promise.all([
        fetch("/api/user/saved"),
        fetch("/api/user/saved-datasets"),
      ]);

      if (papersRes.ok) {
        const pData = await papersRes.json();
        setSavedPapers(pData.papers || []);
      }
      if (datasetsRes.ok) {
        const dData = await datasetsRes.json();
        setSavedDatasets(dData.datasets || []);
      }
    } catch (e) {
      console.warn("Failed to load library items:", e);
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

  const handleDeleteDataset = async (datasetId: string) => {
    try {
      const res = await fetch(`/api/user/saved-datasets?datasetId=${encodeURIComponent(datasetId)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setSavedDatasets((prev) => prev.filter((d) => d.datasetId !== datasetId));
      }
    } catch (e) {
      console.warn("Delete dataset error:", e);
    }
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-slate-800 bg-[#0c1222] p-8 text-center my-16">
        <Bookmark className="mx-auto h-10 w-10 text-slate-500 mb-3" />
        <h2 className="text-lg font-bold text-white">Sign In to Access Your Library</h2>
        <p className="mt-2 text-xs text-slate-400 leading-relaxed">
          Create a free account or sign in to bookmark research papers, curate machine learning datasets, and organize your studies.
        </p>
        <button
          onClick={() => onOpenAuth("signup")}
          className="mt-5 rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white shadow hover:bg-blue-500 transition"
        >
          Create Free Account
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 py-6">
      {/* Title & Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-white">My Research Library</h1>
          <p className="text-xs text-slate-400 mt-1">
            Personal curated workspace of saved scientific literature and benchmark datasets.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex rounded-xl bg-slate-900 p-1 border border-slate-800 self-start sm:self-auto">
          <button
            onClick={() => setActiveTab("papers")}
            className={`flex items-center space-x-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
              activeTab === "papers"
                ? "bg-blue-600 text-white shadow"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Saved Papers ({savedPapers.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("datasets")}
            className={`flex items-center space-x-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
              activeTab === "datasets"
                ? "bg-purple-600 text-white shadow"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Database className="h-3.5 w-3.5" />
            <span>Saved Datasets ({savedDatasets.length})</span>
          </button>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 space-y-2">
          <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
          <p className="text-xs text-slate-400">Loading your saved research items...</p>
        </div>
      ) : activeTab === "papers" ? (
        savedPapers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-800 p-16 text-center">
            <BookOpen className="mx-auto h-10 w-10 text-slate-600 mb-2" />
            <h3 className="text-sm font-semibold text-slate-300">No saved papers yet</h3>
            <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
              Click the bookmark icon on any paper card in the Research Papers tab to add it here.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {savedPapers.map((paper) => (
              <div
                key={paper.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-slate-800 bg-[#0c1222] p-4 hover:border-slate-700 transition"
              >
                <div className="space-y-1 max-w-2xl">
                  <div className="flex items-center space-x-2">
                    <span className="rounded bg-blue-500/10 px-2 py-0.5 text-[10px] font-semibold text-blue-400 border border-blue-500/20">
                      {paper.category}
                    </span>
                    <span className="text-[11px] text-slate-400 font-mono">{paper.year}</span>
                    <span className="text-[11px] text-slate-500 truncate">• {paper.venue}</span>
                  </div>

                  <h3
                    onClick={() =>
                      onOpenPaperInApp({
                        id: paper.paperId,
                        title: paper.title,
                        authors: paper.authors ? paper.authors.split(", ") : [],
                        year: paper.year,
                        venue: paper.venue,
                        doi: paper.doi,
                        url: paper.url,
                        pdfUrl: paper.pdfUrl,
                        abstract: "Full abstract in record.",
                        citationCount: 0,
                        sources: ["Library"],
                        category: paper.category,
                        categorySlug: "saved",
                        categoryColor: "#3b82f6",
                        openAccess: Boolean(paper.pdfUrl),
                        isOpenAccessPdf: Boolean(paper.pdfUrl),
                      })
                    }
                    className="cursor-pointer text-sm font-bold text-slate-100 hover:text-blue-400 transition"
                  >
                    {paper.title}
                  </h3>
                  <p className="text-xs text-slate-400 truncate">{paper.authors}</p>
                </div>

                <div className="flex items-center space-x-2 shrink-0">
                  <button
                    onClick={() =>
                      onOpenPaperInApp({
                        id: paper.paperId,
                        title: paper.title,
                        authors: paper.authors ? paper.authors.split(", ") : [],
                        year: paper.year,
                        venue: paper.venue,
                        doi: paper.doi,
                        url: paper.url,
                        pdfUrl: paper.pdfUrl,
                        abstract: "Full abstract in record.",
                        citationCount: 0,
                        sources: ["Library"],
                        category: paper.category,
                        categorySlug: "saved",
                        categoryColor: "#3b82f6",
                        openAccess: Boolean(paper.pdfUrl),
                        isOpenAccessPdf: Boolean(paper.pdfUrl),
                      })
                    }
                    className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500 transition flex items-center space-x-1"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>Read In-App</span>
                  </button>

                  <button
                    onClick={() =>
                      onOpenPaperSummary({
                        id: paper.paperId,
                        title: paper.title,
                        authors: paper.authors ? paper.authors.split(", ") : [],
                        year: paper.year,
                        venue: paper.venue,
                        doi: paper.doi,
                        url: paper.url,
                        pdfUrl: paper.pdfUrl,
                        abstract: "Full abstract in record.",
                        citationCount: 0,
                        sources: ["Library"],
                        category: paper.category,
                        categorySlug: "saved",
                        categoryColor: "#3b82f6",
                        openAccess: Boolean(paper.pdfUrl),
                        isOpenAccessPdf: Boolean(paper.pdfUrl),
                      })
                    }
                    className="rounded-lg border border-indigo-500/30 bg-indigo-950/30 px-3 py-1.5 text-xs font-semibold text-indigo-300 hover:bg-indigo-900/50 transition flex items-center space-x-1"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
                    <span>Summary</span>
                  </button>

                  <a
                    href={paper.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg bg-slate-800 p-2 text-slate-400 hover:text-white transition"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>

                  <button
                    onClick={() => handleDeletePaper(paper.paperId)}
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
        /* Saved Datasets Tab */
        savedDatasets.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-800 p-16 text-center">
            <Database className="mx-auto h-10 w-10 text-slate-600 mb-2" />
            <h3 className="text-sm font-semibold text-slate-300">No saved datasets yet</h3>
            <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
              Save ML benchmark datasets from the Datasets section to organize them here.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {savedDatasets.map((ds) => (
              <div
                key={ds.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-slate-800 bg-[#0c1222] p-4 hover:border-slate-700 transition"
              >
                <div className="space-y-1 max-w-2xl">
                  <div className="flex items-center space-x-2">
                    <span className="rounded bg-purple-500/10 px-2 py-0.5 text-[10px] font-semibold text-purple-300 border border-purple-500/20">
                      {ds.source}
                    </span>
                    <span className="text-[10px] font-mono text-cyan-300 bg-cyan-950/30 px-1.5 py-0.2 rounded border border-cyan-800/30">
                      {ds.dataType}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">
                      {ds.mlTask}
                    </span>
                  </div>

                  <h3
                    onClick={() =>
                      onOpenDatasetDetails({
                        id: ds.datasetId,
                        name: ds.name,
                        description: ds.description,
                        source: ds.source as any,
                        creator: "Verified Contributor",
                        fileFormats: ["CSV", "Parquet"],
                        dataType: ds.dataType as any,
                        mlTask: ds.mlTask as any,
                        license: "Open Data",
                        url: ds.url,
                        downloadUrl: ds.downloadUrl,
                        mlSuitability: {
                          taskFit: "General machine learning analysis",
                          cvOrNlp: ds.dataType === "Image" ? "Computer Vision" : ds.dataType === "Text" ? "NLP" : "Tabular ML",
                          trainingApplication: "Supervised and semi-supervised benchmark evaluations",
                          evaluationMetrics: "Accuracy / F1 / Loss",
                        },
                        category: `${ds.mlTask} (${ds.dataType})`,
                        categoryColor: "#8b5cf6",
                      })
                    }
                    className="cursor-pointer text-sm font-bold text-slate-100 hover:text-purple-400 transition"
                  >
                    {ds.name}
                  </h3>
                  <p className="text-xs text-slate-400 line-clamp-2">{ds.description}</p>
                </div>

                <div className="flex items-center space-x-2 shrink-0">
                  <button
                    onClick={() =>
                      onOpenDatasetDetails({
                        id: ds.datasetId,
                        name: ds.name,
                        description: ds.description,
                        source: ds.source as any,
                        creator: "Verified Contributor",
                        fileFormats: ["CSV", "Parquet"],
                        dataType: ds.dataType as any,
                        mlTask: ds.mlTask as any,
                        license: "Open Data",
                        url: ds.url,
                        downloadUrl: ds.downloadUrl,
                        mlSuitability: {
                          taskFit: "General machine learning analysis",
                          cvOrNlp: ds.dataType === "Image" ? "Computer Vision" : ds.dataType === "Text" ? "NLP" : "Tabular ML",
                          trainingApplication: "Supervised and semi-supervised benchmark evaluations",
                          evaluationMetrics: "Accuracy / F1 / Loss",
                        },
                        category: `${ds.mlTask} (${ds.dataType})`,
                        categoryColor: "#8b5cf6",
                      })
                    }
                    className="rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-purple-500 transition"
                  >
                    Explore Details
                  </button>

                  <a
                    href={ds.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg bg-slate-800 p-2 text-slate-400 hover:text-white transition"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>

                  {ds.downloadUrl && (
                    <a
                      href={ds.downloadUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg bg-emerald-950/40 border border-emerald-500/30 p-2 text-emerald-400 hover:text-white transition"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </a>
                  )}

                  <button
                    onClick={() => handleDeleteDataset(ds.datasetId)}
                    className="rounded-lg p-2 text-slate-500 hover:bg-rose-500/10 hover:text-rose-400 transition"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      )}
    </div>
  );
}
