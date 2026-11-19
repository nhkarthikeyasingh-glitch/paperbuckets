"use client";

import React from "react";
import { DatasetItem } from "@/lib/types";
import {
  X,
  ExternalLink,
  Download,
  Bookmark,
  Check,
  Brain,
  Cpu,
  Layers,
  FileSpreadsheet,
  ShieldCheck,
  Sparkles,
  Info,
} from "lucide-react";

interface DatasetDetailModalProps {
  dataset: DatasetItem | null;
  onClose: () => void;
  onSaveDataset: (dataset: DatasetItem) => void;
  isSaved?: boolean;
}

export default function DatasetDetailModal({
  dataset,
  onClose,
  onSaveDataset,
  isSaved = false,
}: DatasetDetailModalProps) {
  if (!dataset) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md animate-in fade-in duration-150">
      <div className="relative flex h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-800 bg-[#0c1222] shadow-2xl">
        {/* Top Header */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-[#090d16] px-5 py-4">
          <div className="flex items-center space-x-3 overflow-hidden">
            <span
              className="inline-flex shrink-0 items-center rounded-lg px-2.5 py-1 text-xs font-semibold"
              style={{
                backgroundColor: `${dataset.categoryColor}20`,
                color: dataset.categoryColor,
              }}
            >
              {dataset.source}
            </span>
            <h2 className="truncate text-base sm:text-lg font-bold text-slate-100 max-w-xl">
              {dataset.name}
            </h2>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => onSaveDataset(dataset)}
              className={`flex items-center space-x-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                isSaved
                  ? "bg-purple-600/20 text-purple-400 border border-purple-500/30"
                  : "bg-slate-800 text-slate-300 hover:text-white"
              }`}
            >
              {isSaved ? <Check className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
              <span>{isSaved ? "Saved" : "Save Dataset"}</span>
            </button>

            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6">
          {/* Section 1: Overview */}
          <div className="rounded-xl border border-slate-800 bg-[#0f172a] p-5 sm:p-6 space-y-3">
            <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-purple-400">
              <Info className="h-4 w-4" />
              <span>1. Dataset Overview & Context</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-white leading-snug">
              {dataset.name}
            </h1>
            <p className="text-sm leading-relaxed text-slate-300">
              {dataset.description}
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-slate-800/80 text-xs text-slate-400">
              <span><strong>Creator / Team:</strong> {dataset.creator}</span>
              <span>•</span>
              <span><strong>Hosting Source:</strong> {dataset.source}</span>
              <span>•</span>
              <span><strong>License:</strong> {dataset.license}</span>
            </div>
          </div>

          {/* Section 2: Technical Specifications & Data Information */}
          <div className="rounded-xl border border-slate-800 bg-[#0f172a] p-5 sm:p-6 space-y-4">
            <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-blue-400">
              <FileSpreadsheet className="h-4 w-4" />
              <span>2. Dataset Information & Feature Dimensions</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="rounded-lg bg-slate-900/80 p-3 border border-slate-800">
                <span className="text-[10px] uppercase font-bold text-slate-500 block mb-0.5">Data Type</span>
                <span className="text-slate-200 font-semibold">{dataset.dataType}</span>
              </div>
              <div className="rounded-lg bg-slate-900/80 p-3 border border-slate-800">
                <span className="text-[10px] uppercase font-bold text-slate-500 block mb-0.5">Primary ML Task</span>
                <span className="text-slate-200 font-semibold">{dataset.mlTask}</span>
              </div>
              <div className="rounded-lg bg-slate-900/80 p-3 border border-slate-800">
                <span className="text-[10px] uppercase font-bold text-slate-500 block mb-0.5">Samples / Rows</span>
                <span className="text-slate-200 font-semibold">{dataset.samplesCount || "Verified records"}</span>
              </div>
              <div className="rounded-lg bg-slate-900/80 p-3 border border-slate-800">
                <span className="text-[10px] uppercase font-bold text-slate-500 block mb-0.5">File Formats</span>
                <span className="text-slate-200 font-semibold">{dataset.fileFormats.join(", ")}</span>
              </div>
            </div>

            {dataset.classes && (
              <div className="rounded-lg bg-slate-900/60 p-3 border border-slate-800 text-xs text-slate-300">
                <span className="text-slate-400 font-bold block mb-1">Target Classes & Labels:</span>
                <p>{dataset.classes}</p>
              </div>
            )}
          </div>

          {/* Section 3: ML Suitability & Recommended Modeling */}
          <div className="rounded-xl border border-purple-500/30 bg-purple-950/20 p-5 sm:p-6 space-y-4">
            <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-purple-300">
              <Sparkles className="h-4 w-4 text-purple-400" />
              <span>3. Machine Learning / Deep Learning Suitability</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1">
                <span className="font-bold text-purple-300 block">Recommended Architecture / Models:</span>
                <p className="text-slate-300 leading-relaxed bg-slate-900/60 p-3 rounded-lg border border-slate-800">
                  {dataset.mlSuitability.cvOrNlp}
                </p>
              </div>

              <div className="space-y-1">
                <span className="font-bold text-purple-300 block">Optimal Task Fit & Goal:</span>
                <p className="text-slate-300 leading-relaxed bg-slate-900/60 p-3 rounded-lg border border-slate-800">
                  {dataset.mlSuitability.taskFit}
                </p>
              </div>

              <div className="space-y-1">
                <span className="font-bold text-purple-300 block">Training & Loss Formulation:</span>
                <p className="text-slate-300 leading-relaxed bg-slate-900/60 p-3 rounded-lg border border-slate-800">
                  {dataset.mlSuitability.trainingApplication}
                </p>
              </div>

              <div className="space-y-1">
                <span className="font-bold text-purple-300 block">Evaluation Metrics to Track:</span>
                <p className="text-slate-300 leading-relaxed bg-slate-900/60 p-3 rounded-lg border border-slate-800 font-mono">
                  {dataset.mlSuitability.evaluationMetrics}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer Links */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 bg-[#090d16] px-5 py-4">
          <div className="text-xs text-slate-400">
            <span>Verified repository record from <strong>{dataset.source}</strong></span>
          </div>

          <div className="flex items-center space-x-3">
            {dataset.downloadUrl && (
              <a
                href={dataset.downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center space-x-1.5 rounded-xl border border-emerald-500/40 bg-emerald-950/40 px-3.5 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-900/50 hover:text-white transition"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Direct Download</span>
              </a>
            )}

            <a
              href={dataset.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center space-x-1.5 rounded-xl bg-purple-600 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-purple-600/30 hover:bg-purple-500 transition"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Open on {dataset.source}</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
