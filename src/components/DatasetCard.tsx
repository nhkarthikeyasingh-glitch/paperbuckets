"use client";

import React from "react";
import { DatasetItem } from "@/lib/types";
import {
  ExternalLink,
  Download,
  Bookmark,
  Check,
  Cpu,
  Brain,
  FileSpreadsheet,
  Layers,
  Sparkles,
} from "lucide-react";

interface DatasetCardProps {
  dataset: DatasetItem;
  onOpenDetails: (dataset: DatasetItem) => void;
  onSaveDataset: (dataset: DatasetItem) => void;
  isSaved?: boolean;
}

export default function DatasetCard({
  dataset,
  onOpenDetails,
  onSaveDataset,
  isSaved = false,
}: DatasetCardProps) {
  const sourceColorMap: Record<string, string> = {
    "Hugging Face": "#ffcc4d",
    OpenML: "#10b981",
    Zenodo: "#3b82f6",
    Kaggle: "#20beff",
    "UCI Repository": "#f59e0b",
  };

  const badgeColor = sourceColorMap[dataset.source] || "#3b82f6";

  return (
    <div className="group relative flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#0c1222]/90 p-5 sm:p-6 transition-all duration-200 hover:border-slate-700 hover:bg-[#0f172a] hover:shadow-xl hover:shadow-purple-950/20">
      <div>
        {/* Top Badges */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex flex-wrap items-center gap-2">
            {/* Source Tag */}
            <span
              className="inline-flex items-center rounded-lg px-2.5 py-1 text-[11px] font-semibold tracking-wide border font-mono"
              style={{
                backgroundColor: `${badgeColor}15`,
                color: badgeColor,
                borderColor: `${badgeColor}40`,
              }}
            >
              {dataset.source}
            </span>

            {/* ML Task Tag */}
            <span className="inline-flex items-center rounded-md bg-purple-500/10 px-2 py-0.5 text-[10px] font-semibold text-purple-300 border border-purple-500/20">
              <Brain className="h-3 w-3 mr-1" />
              {dataset.mlTask}
            </span>

            {/* Data Type Tag */}
            <span className="inline-flex items-center rounded-md bg-cyan-500/10 px-2 py-0.5 text-[10px] font-semibold text-cyan-300 border border-cyan-500/20">
              <FileSpreadsheet className="h-3 w-3 mr-1" />
              {dataset.dataType}
            </span>

            {/* License Tag */}
            <span className="text-[10px] text-slate-500 font-mono">
              {dataset.license}
            </span>
          </div>

          {/* Bookmark Button */}
          <button
            onClick={() => onSaveDataset(dataset)}
            title={isSaved ? "Saved in your dataset library" : "Save dataset"}
            className={`rounded-lg p-1.5 transition ${
              isSaved
                ? "bg-purple-600/20 text-purple-400 border border-purple-500/30"
                : "text-slate-400 hover:bg-slate-800 hover:text-white"
            }`}
          >
            {isSaved ? <Check className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
          </button>
        </div>

        {/* Dataset Name */}
        <h3
          onClick={() => onOpenDetails(dataset)}
          className="cursor-pointer text-base sm:text-lg font-bold leading-snug text-slate-100 transition-colors group-hover:text-purple-400"
        >
          {dataset.name}
        </h3>

        {/* Creator & Quick Stats */}
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400 font-medium">
          <span className="text-slate-300">By {dataset.creator}</span>
          {dataset.samplesCount && (
            <>
              <span>•</span>
              <span className="font-mono text-slate-300">{dataset.samplesCount}</span>
            </>
          )}
          {dataset.featuresCount && (
            <>
              <span>•</span>
              <span className="font-mono text-slate-400">{dataset.featuresCount}</span>
            </>
          )}
          {dataset.size && (
            <>
              <span>•</span>
              <span className="font-mono text-slate-400">{dataset.size}</span>
            </>
          )}
        </div>

        {/* Description */}
        <p className="mt-3 text-xs text-slate-300/90 leading-relaxed">
          {dataset.description}
        </p>

        {/* ML Suitability Preview Box */}
        <div className="mt-4 rounded-xl border border-purple-500/20 bg-purple-950/20 p-3 text-xs text-purple-200">
          <div className="flex items-center space-x-1.5 font-semibold text-purple-300 mb-1">
            <Sparkles className="h-3.5 w-3.5" />
            <span>ML Suitability & Architecture Fit:</span>
          </div>
          <p className="text-[11px] text-slate-300 leading-normal">
            {dataset.mlSuitability.cvOrNlp} — {dataset.mlSuitability.taskFit}
          </p>
        </div>
      </div>

      {/* Action Footer */}
      <div className="mt-5 pt-4 border-t border-slate-800/80 flex flex-wrap items-center gap-2">
        {/* Option 1: Open Dataset on Repository */}
        <a
          href={dataset.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center space-x-1.5 rounded-xl border border-slate-700 bg-slate-900/60 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition"
        >
          <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
          <span>Open on {dataset.source}</span>
        </a>

        {/* Option 2: Explore In-App Details */}
        <button
          onClick={() => onOpenDetails(dataset)}
          className="inline-flex items-center space-x-1.5 rounded-xl bg-purple-600/90 px-3.5 py-2 text-xs font-semibold text-white shadow-sm shadow-purple-600/30 hover:bg-purple-600 transition"
        >
          <Cpu className="h-3.5 w-3.5" />
          <span>Explore ML Details</span>
        </button>

        {/* Option 3: Download if permitted */}
        {dataset.downloadUrl && (
          <a
            href={dataset.downloadUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center space-x-1.5 rounded-xl border border-emerald-500/30 bg-emerald-950/30 px-3 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-900/50 hover:text-white transition"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download</span>
          </a>
        )}
      </div>
    </div>
  );
}
