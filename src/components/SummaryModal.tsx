"use client";

import React, { useState, useEffect, useCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  X,
  Copy,
  Check,
  BookOpen,
  RotateCw,
  ChevronDown,
  ChevronUp,
  Loader2,
  Database,
  AlertCircle,
} from "lucide-react";
import type { PaperItem, DetailedPaperSummary } from "@/lib/types";

interface SummaryModalProps {
  paper: PaperItem | null;
  onClose: () => void;
  onOpenInApp: (paper: PaperItem) => void;
}

export default function SummaryModal({ paper, onClose, onOpenInApp }: SummaryModalProps) {
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState<DetailedPaperSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [openAll, setOpenAll] = useState(true);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

  const loadSummary = useCallback(async (p: PaperItem, forceRegenerate = false) => {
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
          pdfUrl: p.pdfUrl,
          forceRegenerate,
        }),
      });
      if (!res.ok) throw new Error("Failed to generate explanation.");
      const data: DetailedPaperSummary = await res.json();
      setSummary(data);
    } catch (err: any) {
      setError(err.message || "Could not load summary.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (paper) {
      setCollapsed(new Set());
      setOpenAll(true);
      loadSummary(paper);
    }
  }, [paper, loadSummary]);

  const toggle = (key: string) => {
    setCollapsed((prev) => {
      const n = new Set(prev);
      if (n.has(key)) n.delete(key);
      else n.add(key);
      return n;
    });
  };

  const toggleAll = () => {
    if (openAll) {
      setCollapsed(
        new Set([
          "background", "problem", "objectives", "existing", "methodology",
          "architecture", "tools", "dataset", "results", "comparison",
          "advantages", "limitations", "future", "takeaway",
        ])
      );
      setOpenAll(false);
    } else {
      setCollapsed(new Set());
      setOpenAll(true);
    }
  };

  const copyText = () => {
    if (!paper || !summary) return;
    const text = [
      `PAPER: ${paper.title}`,
      `SOURCE: ${summary.sourceType} | ENGINE: ${summary.engine}`,
      `\nOVERVIEW\n${summary.overview}`,
      `\n1. RESEARCH BACKGROUND\n${summary.background}`,
      `\n2. PROBLEM STATEMENT\n${summary.problem}`,
      `\n3. RESEARCH OBJECTIVES\n${summary.objectives}`,
      `\n4. EXISTING METHODS\n${summary.existingMethods}`,
      `\n5. PROPOSED METHODOLOGY\n- Input: ${summary.methodology.inputData}\n- Preprocessing: ${summary.methodology.preprocessing}\n- Algorithms: ${summary.methodology.algorithms}\n- Workflow: ${summary.methodology.workflow}\n- Output: ${summary.methodology.output}`,
      `\n6. ARCHITECTURE\n${summary.architecture}`,
      `\n7. TOOLS & TECHNOLOGIES\n${summary.toolsAndTech.join(", ")}`,
      `\n8. DATASET & SETUP\n${summary.datasetAndSetup}`,
      `\n9. RESULTS & FINDINGS\n${summary.resultsAndFindings}`,
      `\n10. COMPARISON\n${summary.comparisonWithExisting}`,
      `\n11. ADVANTAGES\n${summary.advantages.map((a) => `- ${a}`).join("\n")}`,
      `\n12. LIMITATIONS\n${summary.limitations.map((l) => `- ${l}`).join("\n")}`,
      `\n13. FUTURE SCOPE\n${summary.futureScope}`,
      `\n14. FINAL TAKEAWAY\n${summary.finalTakeaway}`,
    ].join("\n");
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const Section = ({
    id,
    num,
    title,
    children,
    accent,
  }: {
    id: string;
    num: string;
    title: string;
    children: React.ReactNode;
    accent?: string;
  }) => {
    const isClosed = collapsed.has(id);
    return (
      <div className="border-b border-rule py-4">
        <button
          type="button"
          onClick={() => toggle(id)}
          className="flex w-full items-center justify-between gap-3 text-left"
        >
          <span className="flex items-baseline gap-3">
            <span className="font-mono text-[11px]" style={{ color: accent || "#E4002B" }}>
              {num}
            </span>
            <span className="font-display text-xl text-ink">{title}</span>
          </span>
          {isClosed ? (
            <ChevronDown className="h-4 w-4 shrink-0 text-ink-muted" />
          ) : (
            <ChevronUp className="h-4 w-4 shrink-0 text-ink-muted" />
          )}
        </button>
        {!isClosed && <div className="mt-2.5 pl-7 text-sm leading-relaxed text-ink-muted">{children}</div>}
      </div>
    );
  };

  return (
    <AnimatePresence>
      {paper && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0A0A]/70 p-2 backdrop-blur-[2px] sm:p-5"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`Detailed summary of ${paper.title}`}
            initial={{ y: 28, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 20, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[92vh] w-full max-w-4xl flex-col border border-ink bg-paper text-ink shadow-2xl"
          >
            {/* Header */}
            <div className="border-b border-ink bg-plate px-5 py-4 sm:px-7">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="meta-label text-vermilion">14-Section Explanation</span>
                    {summary && (
                      <>
                        <span className="border border-rule bg-ledger px-2 py-0.5 font-mono text-[10px] text-ink">
                          Based on: {summary.sourceType === "full_text" ? "Full text" : "Abstract & metadata only"}
                        </span>
                        <span className="border border-rule bg-ledger px-2 py-0.5 font-mono text-[10px] uppercase text-ink-muted">
                          Engine: {summary.engine}
                        </span>
                        {summary.cached && (
                          <span className="inline-flex items-center gap-1 border border-teal/40 bg-teal-soft px-2 py-0.5 font-mono text-[10px] text-teal">
                            <Database className="h-3 w-3" /> Cached
                          </span>
                        )}
                      </>
                    )}
                  </div>
                  <h2 className="mt-2 font-display text-2xl leading-snug sm:text-3xl">
                    {paper.title}
                  </h2>
                  <p className="mt-1 text-xs text-ink-muted">
                    {paper.authors.slice(0, 4).join(", ")} · {paper.venue} ({paper.year ?? "n.d."})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="shrink-0 border border-rule p-1.5 text-ink-muted hover:border-ink hover:text-ink"
                  aria-label="Close summary"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-7">
              {loading ? (
                <div className="flex flex-col items-center justify-center py-24 text-center">
                  <Loader2 className="h-7 w-7 animate-spin text-vermilion" />
                  <p className="mt-3 font-display text-2xl">Structuring explanation…</p>
                  <p className="mt-1 text-xs text-ink-muted">
                    Checking local SQLite cache and grounding sections in available text.
                  </p>
                </div>
              ) : error ? (
                <div className="flex items-start gap-2.5 border border-vermilion bg-vermilion-soft p-4 text-sm text-[#f58aa6]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              ) : summary ? (
                <div>
                  {/* Concise Overview Strip */}
                  <div className="pb-glass-panel mb-4 rounded-xl border border-vermilion/40 p-5 text-ink">
                    <span className="meta-label text-vermilion">Concise Overview</span>
                    <p className="mt-2 text-sm leading-relaxed text-ink">{summary.overview}</p>
                  </div>

                  <div className="mb-2 flex items-center justify-end gap-4">
                    <button
                      type="button"
                      onClick={toggleAll}
                      className="font-mono text-[11px] text-ink-muted underline underline-offset-4 hover:text-ink"
                    >
                      {openAll ? "Collapse all sections" : "Expand all sections"}
                    </button>
                    <button
                      type="button"
                      onClick={() => loadSummary(paper, true)}
                      className="inline-flex items-center gap-1 font-mono text-[11px] text-vermilion hover:underline"
                    >
                      <RotateCw className="h-3 w-3" /> Regenerate
                    </button>
                  </div>

                  <Section id="background" num="01" title="Research Background">
                    <p>{summary.background}</p>
                  </Section>
                  <Section id="problem" num="02" title="Problem Statement" accent="#E4002B">
                    <p className="text-ink font-medium">{summary.problem}</p>
                  </Section>
                  <Section id="objectives" num="03" title="Research Objectives">
                    <p>{summary.objectives}</p>
                  </Section>
                  <Section id="existing" num="04" title="Existing Methods">
                    <p>{summary.existingMethods}</p>
                  </Section>
                  <Section id="methodology" num="05" title="Proposed Methodology" accent="#15803D">
                    <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="border border-rule bg-plate p-3">
                        <dt className="meta-label text-[10px] text-teal">Input Data</dt>
                        <dd className="mt-1 text-xs text-ink">{summary.methodology.inputData}</dd>
                      </div>
                      <div className="border border-rule bg-plate p-3">
                        <dt className="meta-label text-[10px] text-teal">Preprocessing</dt>
                        <dd className="mt-1 text-xs text-ink">{summary.methodology.preprocessing}</dd>
                      </div>
                      <div className="border border-rule bg-plate p-3">
                        <dt className="meta-label text-[10px] text-teal">Algorithms / Models</dt>
                        <dd className="mt-1 font-mono text-xs text-ink">{summary.methodology.algorithms}</dd>
                      </div>
                      <div className="border border-rule bg-plate p-3">
                        <dt className="meta-label text-[10px] text-teal">Output</dt>
                        <dd className="mt-1 text-xs text-ink">{summary.methodology.output}</dd>
                      </div>
                      <div className="border border-rule bg-plate p-3 sm:col-span-2">
                        <dt className="meta-label text-[10px] text-teal">Workflow</dt>
                        <dd className="mt-1 text-xs leading-relaxed text-ink">{summary.methodology.workflow}</dd>
                      </div>
                    </dl>
                  </Section>
                  <Section id="architecture" num="06" title="Architecture &amp; Workflow">
                    <p>{summary.architecture}</p>
                  </Section>
                  <Section id="tools" num="07" title="Tools &amp; Technologies">
                    <div className="flex flex-wrap gap-1.5">
                      {summary.toolsAndTech.map((t) => (
                        <span key={t} className="border border-rule bg-ledger px-2 py-0.5 font-mono text-xs text-ink">
                          {t}
                        </span>
                      ))}
                    </div>
                  </Section>
                  <Section id="dataset" num="08" title="Dataset &amp; Experimental Setup">
                    <p>{summary.datasetAndSetup}</p>
                  </Section>
                  <Section id="results" num="09" title="Results &amp; Key Findings" accent="#15803D">
                    <p className="text-ink font-medium">{summary.resultsAndFindings}</p>
                  </Section>
                  <Section id="comparison" num="10" title="Comparison with Existing Methods">
                    <p>{summary.comparisonWithExisting}</p>
                  </Section>
                  <Section id="advantages" num="11" title="Advantages">
                    <ul className="list-disc space-y-1 pl-4">
                      {summary.advantages.map((a, i) => <li key={i}>{a}</li>)}
                    </ul>
                  </Section>
                  <Section id="limitations" num="12" title="Limitations &amp; Transparency" accent="#A46C18">
                    <ul className="list-disc space-y-1 pl-4">
                      {summary.limitations.map((l, i) => <li key={i}>{l}</li>)}
                    </ul>
                  </Section>
                  <Section id="future" num="13" title="Future Scope">
                    <p>{summary.futureScope}</p>
                  </Section>
                  <Section id="takeaway" num="14" title="Final Takeaway" accent="#002FA7">
                    <p className="text-ink font-medium">{summary.finalTakeaway}</p>
                  </Section>
                </div>
              ) : null}
            </div>

            {/* Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink bg-ledger px-5 py-3.5 sm:px-7">
              <button
                type="button"
                onClick={copyText}
                disabled={!summary}
                className="inline-flex items-center gap-1.5 border border-ink bg-plate px-3 py-1.5 text-xs font-medium text-ink transition hover:bg-ink hover:text-paper disabled:opacity-40"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-teal" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copied full explanation" : "Copy all 14 sections"}
              </button>
              <button
                type="button"
                onClick={() => {
                  const p = paper;
                  onClose();
                  onOpenInApp(p);
                }}
                className="btn-wipe inline-flex items-center gap-1.5 border border-ink bg-ink px-4 py-1.5 text-xs font-semibold text-paper transition"
              >
                <BookOpen className="h-3.5 w-3.5" />
                Open In-App Reader
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
