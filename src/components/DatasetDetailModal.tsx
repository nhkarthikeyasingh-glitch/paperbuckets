"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, ExternalLink, Download, Bookmark, Check, AlertCircle } from "lucide-react";
import type { DatasetItem } from "@/lib/types";

interface DatasetDetailModalProps {
  dataset: DatasetItem | null;
  onClose: () => void;
  onToggleSave: (dataset: DatasetItem) => void;
  isSaved: boolean;
}

export default function DatasetDetailModal({
  dataset,
  onClose,
  onToggleSave,
  isSaved,
}: DatasetDetailModalProps) {
  return (
    <AnimatePresence>
      {dataset && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0A0A]/70 p-3 backdrop-blur-[2px] sm:p-5"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`Details for dataset ${dataset.name}`}
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 20, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90vh] w-full max-w-3xl flex-col border border-ink bg-paper text-ink shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-ink bg-plate px-6 py-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="border px-2 py-0.5 font-mono text-[10px]"
                    style={{ borderColor: dataset.categoryColor, color: dataset.categoryColor }}
                  >
                    {dataset.source}
                  </span>
                  <span className="bg-ledger px-2 py-0.5 font-mono text-[10px] text-ink-muted">
                    {dataset.domain}
                  </span>
                </div>
                <h2 className="mt-2 font-display text-2xl leading-snug sm:text-3xl">
                  {dataset.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="shrink-0 border border-rule p-1.5 text-ink-muted hover:border-ink hover:text-ink"
                aria-label="Close dataset details"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 space-y-6 overflow-y-auto p-6">
              <div>
                <h3 className="meta-label mb-2 text-ink-muted">Overview (Repository Record)</h3>
                <p className="measure text-sm leading-relaxed text-ink">{dataset.description}</p>
              </div>

              <div className="border-y border-rule py-4">
                <h3 className="meta-label mb-3 text-ink-muted">Verified Metadata</h3>
                <dl className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
                  <div>
                    <dt className="text-ink-muted">Creator</dt>
                    <dd className="mt-0.5 font-medium text-ink">{dataset.creator}</dd>
                  </div>
                  <div>
                    <dt className="text-ink-muted">Modality</dt>
                    <dd className="mt-0.5 font-mono font-medium text-ink">{dataset.dataType}</dd>
                  </div>
                  <div>
                    <dt className="text-ink-muted">Task</dt>
                    <dd className="mt-0.5 font-mono font-medium text-ink">{dataset.mlTask}</dd>
                  </div>
                  <div>
                    <dt className="text-ink-muted">Samples / Files</dt>
                    <dd className="mt-0.5 font-mono text-ink">{dataset.samplesCount || "Not reported"}</dd>
                  </div>
                  <div>
                    <dt className="text-ink-muted">Features / Classes</dt>
                    <dd className="mt-0.5 font-mono text-ink">
                      {[dataset.featuresCount, dataset.classes].filter(Boolean).join(" · ") || "Not reported"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-muted">Size</dt>
                    <dd className="mt-0.5 font-mono text-ink">{dataset.size || "Not reported"}</dd>
                  </div>
                  <div>
                    <dt className="text-ink-muted">Formats</dt>
                    <dd className="mt-0.5 font-mono text-ink">{dataset.fileFormats.join(", ")}</dd>
                  </div>
                  <div>
                    <dt className="text-ink-muted">License</dt>
                    <dd className="mt-0.5 font-mono text-ink">{dataset.license}</dd>
                  </div>
                  <div>
                    <dt className="text-ink-muted">Updated</dt>
                    <dd className="mt-0.5 font-mono tabular-nums text-ink">{dataset.updatedAt || "Not reported"}</dd>
                  </div>
                </dl>
              </div>

              {dataset.authNote && (
                <div className="flex items-start gap-2 border border-ochre/60 bg-[#FFFBEB] p-3 text-xs text-[#69440d]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{dataset.authNote}</span>
                </div>
              )}

              {/* Clearly separated inferred ML suggestions */}
              <div className="border border-ink bg-ledger p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="meta-label text-vermilion">ML Suitability Suggestions</span>
                  <span className="border border-rule bg-plate px-2 py-0.5 font-mono text-[9px] uppercase text-ink-muted">
                    Heuristic Guidance · Verify on repo
                  </span>
                </div>
                <dl className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
                  <div>
                    <dt className="font-semibold text-ink">Task Fit</dt>
                    <dd className="mt-1 leading-relaxed text-ink-muted">{dataset.mlSuitability.taskFit}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-ink">Candidate Architectures</dt>
                    <dd className="mt-1 font-mono text-ink">{dataset.mlSuitability.recommendedModels}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-ink">Training Strategy</dt>
                    <dd className="mt-1 leading-relaxed text-ink-muted">{dataset.mlSuitability.trainingApplication}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-ink">Evaluation Metrics</dt>
                    <dd className="mt-1 font-mono text-ink">{dataset.mlSuitability.evaluationMetrics}</dd>
                  </div>
                </dl>
              </div>
            </div>

            {/* Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink bg-ledger px-6 py-4">
              <button
                type="button"
                onClick={() => onToggleSave(dataset)}
                className={`inline-flex items-center gap-1.5 border px-3.5 py-2 text-xs font-medium ${
                  isSaved
                    ? "border-teal bg-teal-soft text-teal"
                    : "border-ink bg-plate text-ink hover:bg-ink hover:text-paper"
                }`}
              >
                {isSaved ? <Check className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
                {isSaved ? "Saved" : "Save Dataset"}
              </button>

              <div className="flex flex-wrap gap-2">
                {dataset.downloadUrl && (
                  <a
                    href={dataset.downloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 border border-teal bg-teal-soft px-3.5 py-2 text-xs font-semibold text-teal hover:bg-teal hover:text-[var(--accent-contrast)]"
                  >
                    <Download className="h-3.5 w-3.5" /> Download Page
                  </a>
                )}
                <a
                  href={dataset.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-wipe inline-flex items-center gap-1.5 border border-ink bg-ink px-4 py-2 text-xs font-semibold text-paper transition"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Open {dataset.source}
                </a>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
