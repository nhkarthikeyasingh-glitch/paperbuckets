"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ExternalLink,
  BookOpen,
  Sparkles,
  Bookmark,
  Check,
  Scale,
  Quote,
  FileText,
  ChevronDown,
  ChevronUp,
  Database,
} from "lucide-react";
import type { PaperItem, CitationFormat } from "@/lib/types";
import { formatCitation } from "@/lib/citations";

interface PaperCardEditorialProps {
  paper: PaperItem;
  index: number;
  onViewInApp: (paper: PaperItem) => void;
  onShowSummary: (paper: PaperItem) => void;
  onToggleSave: (paper: PaperItem) => void;
  onToggleCompare: (paper: PaperItem) => void;
  onDatasetJump?: (name: string) => void;
  isSaved: boolean;
  isCompared: boolean;
}

export default function PaperCardEditorial({
  paper,
  index,
  onViewInApp,
  onShowSummary,
  onToggleSave,
  onToggleCompare,
  onDatasetJump,
  isSaved,
  isCompared,
}: PaperCardEditorialProps) {
  const [expanded, setExpanded] = useState(false);
  const [citeOpen, setCiteOpen] = useState(false);
  const [citeFmt, setCiteFmt] = useState<CitationFormat>("bibtex");
  const [copiedCite, setCopiedCite] = useState(false);

  const hasAbstract = paper.abstract && paper.abstract.trim().length > 0;
  const isLong = hasAbstract && paper.abstract.length > 270;
  const buckets = paper.categories?.length ? paper.categories : [paper.category];

  const handleCopyCite = () => {
    navigator.clipboard.writeText(formatCitation(paper, citeFmt));
    setCopiedCite(true);
    setTimeout(() => setCopiedCite(false), 1800);
  };

  return (
    <article
      className="pb-glass group relative border-b border-rule p-5 transition-colors sm:p-6"
      style={{ borderLeft: `3px solid ${paper.categoryColor || "#52525B"}` }}
    >
      {/* Meta Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="meta-label text-[10px] text-ink-muted">
            {String(index + 1).padStart(2, "0")}
          </span>

          {buckets.map((label, bi) => (
            <span
              key={`${label}-${bi}`}
              className="border px-2 py-0.5 font-mono text-[10px] font-medium"
              style={{
                borderColor: `${paper.categoryColor}66`,
                color: paper.categoryColor,
                backgroundColor: `${paper.categoryColor}0d`,
              }}
            >
              {label}
            </span>
          ))}

          {paper.sourceKind === "web" && (
            <span className="border border-cobalt/40 bg-cobalt/10 px-2 py-0.5 font-mono text-[10px] text-cobalt">
              Web Resource
            </span>
          )}

          {paper.pdfUrl ? (
            <span className="inline-flex items-center gap-1 border border-teal/40 bg-teal-soft px-2 py-0.5 font-mono text-[10px] text-teal">
              <FileText className="h-3 w-3" />
              OA PDF
            </span>
          ) : paper.openAccess ? (
            <span className="border border-teal/30 px-2 py-0.5 font-mono text-[10px] text-teal">
              Open Access
            </span>
          ) : null}
        </div>

        {/* Utility Icons: Cite / Compare / Save */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setCiteOpen((v) => !v)}
            className={`inline-flex items-center gap-1 border px-2 py-1 font-mono text-[10px] transition ${
              citeOpen
                ? "border-ink bg-ink text-paper"
                : "border-rule text-ink-muted hover:border-ink hover:text-ink"
            }`}
            title="Cite this paper"
          >
            <Quote className="h-3 w-3" />
            <span className="hidden sm:inline">Cite</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleCompare(paper)}
            className={`inline-flex items-center gap-1 border px-2 py-1 font-mono text-[10px] transition ${
              isCompared
                ? "border-vermilion bg-vermilion-soft text-vermilion"
                : "border-rule text-ink-muted hover:border-ink hover:text-ink"
            }`}
            title={isCompared ? "Remove from comparison" : "Add to comparison"}
          >
            <Scale className="h-3 w-3" />
            <span className="hidden sm:inline">{isCompared ? "Queued" : "Compare"}</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleSave(paper)}
            className={`inline-flex items-center gap-1 border px-2 py-1 font-mono text-[10px] transition ${
              isSaved
                ? "border-teal bg-teal-soft text-teal"
                : "border-rule text-ink-muted hover:border-ink hover:text-ink"
            }`}
            aria-label={isSaved ? "Remove from library" : "Save paper"}
          >
            {isSaved ? <Check className="h-3 w-3" /> : <Bookmark className="h-3 w-3" />}
            <span className="hidden sm:inline">{isSaved ? "Saved" : "Save"}</span>
          </button>
        </div>
      </div>

      {/* Title */}
      <h3 className="mt-3 font-display text-[22px] leading-snug text-ink sm:text-[26px]">
        <Link
          href={`/papers/${encodeURIComponent(paper.id)}`}
          className="transition-colors hover:text-vermilion"
        >
          {paper.title}
        </Link>
      </h3>

      {/* Bibliographic Line */}
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
        <span className="font-medium text-ink">
          {paper.authors.length > 0
            ? `${paper.authors.slice(0, 4).join(", ")}${paper.authors.length > 4 ? " et al." : ""}`
            : "Authors not listed"}
        </span>
        <span>·</span>
        <span className="font-mono tabular-nums">{paper.year ?? "n.d."}</span>
        <span>·</span>
        <span className="italic">{paper.venue}</span>
        <span>·</span>
        <span className="font-mono tabular-nums">
          {paper.citationCount !== null
            ? `${paper.citationCount.toLocaleString()} citations`
            : "Citations N/A"}
        </span>
        {paper.doi && (
          <>
            <span>·</span>
            <a
              href={`https://doi.org/${paper.doi}`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-[11px] text-cobalt underline-offset-4 hover:underline"
            >
              doi:{paper.doi}
            </a>
          </>
        )}
      </div>

      {/* Source Provenance */}
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {paper.sources.map((src) => (
          <span
            key={src}
            className="bg-ledger px-1.5 py-0.5 font-mono text-[10px] text-ink-muted"
          >
            {src}
          </span>
        ))}
      </div>

      {/* Abstract */}
      <div className="mt-3 text-[13.5px] leading-relaxed text-ink-muted">
        {hasAbstract ? (
          <>
            <p className="measure">
              {expanded || !isLong ? paper.abstract : `${paper.abstract.slice(0, 265)}…`}
            </p>
            {isLong && (
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                className="mt-1 inline-flex items-center gap-1 font-mono text-[11px] font-medium text-ink underline-offset-4 hover:text-vermilion hover:underline"
              >
                {expanded ? "Collapse abstract" : "Read full abstract"}
                {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
              </button>
            )}
          </>
        ) : (
          <p className="italic text-ink-muted/80">
            No abstract was returned by the source index for this record.
          </p>
        )}
      </div>

      {/* Linked datasets if mentioned */}
      {paper.associatedDatasets && paper.associatedDatasets.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-dashed border-rule pt-2.5 text-[11px]">
          <span className="meta-label flex items-center gap-1 text-[10px] text-teal">
            <Database className="h-3 w-3" />
            Mentioned datasets:
          </span>
          {paper.associatedDatasets.map((ds) => (
            <button
              key={ds}
              type="button"
              onClick={() => onDatasetJump?.(ds)}
              className="border border-teal/30 bg-teal-soft px-2 py-0.5 font-mono text-[10px] text-teal transition hover:bg-teal hover:text-[var(--accent-contrast)]"
            >
              {ds} ↗
            </button>
          ))}
        </div>
      )}

      {/* Expandable Citation Export Drawer */}
      {citeOpen && (
        <div className="mt-4 border border-rule bg-ledger p-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1">
              {(["bibtex", "apa", "ieee", "mla", "ris"] as CitationFormat[]).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setCiteFmt(fmt)}
                  className={`border px-2 py-0.5 font-mono text-[10px] uppercase ${
                    citeFmt === fmt
                      ? "border-ink bg-ink text-paper"
                      : "border-rule bg-plate text-ink-muted hover:text-ink"
                  }`}
                >
                  {fmt}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleCopyCite}
              className="font-mono text-[11px] font-medium text-vermilion hover:underline"
            >
              {copiedCite ? "Copied!" : "Copy citation"}
            </button>
          </div>
          <pre className="overflow-x-auto whitespace-pre-wrap bg-plate p-2.5 font-mono text-[11px] leading-relaxed text-ink border border-rule">
            {formatCitation(paper, citeFmt)}
          </pre>
        </div>
      )}

      {/* EXACTLY THREE PRIMARY PAPER ACTIONS */}
      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-rule pt-4">
        <a
          href={paper.url || (paper.doi ? `https://doi.org/${paper.doi}` : "#")}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 border border-rule bg-paper px-3.5 py-2 text-xs font-medium text-ink transition hover:border-ink"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          View Paper on Web
        </a>

        <button
          type="button"
          onClick={() => onViewInApp(paper)}
          className="btn-wipe inline-flex items-center gap-1.5 border border-ink bg-ink px-3.5 py-2 text-xs font-semibold text-paper transition"
        >
          <BookOpen className="h-3.5 w-3.5" />
          View In-App
        </button>

        <button
          type="button"
          onClick={() => onShowSummary(paper)}
          className="inline-flex items-center gap-1.5 rounded-full border border-vermilion/50 bg-vermilion-soft px-3.5 py-2 text-xs font-semibold text-vermilion transition hover:bg-vermilion hover:text-[var(--accent-contrast)]"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Show Summary
        </button>

        <Link
          href={`/papers/${encodeURIComponent(paper.id)}`}
          className="ml-auto font-mono text-[11px] text-ink-muted underline-offset-4 transition hover:text-ink hover:underline"
        >
          Full folio →
        </Link>
      </div>
    </article>
  );
}
