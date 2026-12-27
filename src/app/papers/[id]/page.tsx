"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ExternalLink,
  Bookmark,
  Check,
  Scale,
  Sparkles,
  FileText,
  Download,
  Copy,
  Database,
  Loader2,
  AlertTriangle,
  Save,
  FolderPlus,
} from "lucide-react";
import type { PaperItem, DetailedPaperSummary, CitationFormat } from "@/lib/types";
import { formatCitation } from "@/lib/citations";
import { useApp } from "@/components/AppProvider";
import SummaryModal from "@/components/SummaryModal";

export default function PaperDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const {
    user,
    openAuth,
    savedPaperIds,
    comparePapers,
    collections,
    toggleSavePaper,
    toggleComparePaper,
    refreshLibrary,
    toast,
  } = useApp();

  const [loading, setLoading] = useState(true);
  const [paper, setPaper] = useState<PaperItem | null>(null);
  const [related, setRelated] = useState<PaperItem[]>([]);
  const [summary, setSummary] = useState<DetailedPaperSummary | null>(null);
  const [summaryModalOpen, setSummaryModalOpen] = useState(false);

  const [citeFmt, setCiteFmt] = useState<CitationFormat>("bibtex");
  const [copiedCite, setCopiedCite] = useState(false);

  const [note, setNote] = useState("");
  const [noteSaving, setNoteSaving] = useState(false);
  const [showPdf, setShowPdf] = useState(false);

  useEffect(() => {
    const id = params?.id;
    if (!id) return;
    setLoading(true);
    fetch(`/api/paper/${encodeURIComponent(id)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.paper) {
          setPaper(d.paper);
          setRelated(d.related || []);
          setSummary(d.cachedSummary || null);
          setShowPdf(Boolean(d.paper.pdfUrl));
        }
      })
      .catch(() => setPaper(null))
      .finally(() => setLoading(false));
  }, [params?.id]);

  useEffect(() => {
    if (!user || !paper) return;
    fetch(`/api/user/notes?paperId=${encodeURIComponent(paper.id)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.notes?.[0]?.content) setNote(d.notes[0].content);
      })
      .catch(() => {});
  }, [user, paper]);

  const handleSaveNote = async () => {
    if (!user) {
      openAuth("login");
      return;
    }
    if (!paper) return;
    setNoteSaving(true);
    try {
      const res = await fetch("/api/user/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paperId: paper.id, paperTitle: paper.title, content: note }),
      });
      if (res.ok) toast("Research note saved.");
    } finally {
      setNoteSaving(false);
    }
  };

  const handleToggleCollection = async (collectionId: string) => {
    if (!paper) return;
    const res = await fetch("/api/user/collections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggle", collectionId, paperId: paper.id }),
    });
    if (res.ok) {
      const d = await res.json();
      await refreshLibrary();
      toast(d.added ? "Added to collection." : "Removed from collection.");
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-editorial px-4 py-24 text-center">
        <Loader2 className="mx-auto h-7 w-7 animate-spin text-vermilion" />
        <p className="mt-3 font-mono text-xs text-ink-muted">Loading paper folio…</p>
      </div>
    );
  }

  if (!paper) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="display-chapter">Paper not in local index</h1>
        <p className="mt-3 text-sm text-ink-muted">
          Search for this paper first so PaperBuckets can fetch and cache its latest metadata from
          OpenAlex, arXiv, Semantic Scholar, or Crossref.
        </p>
        <Link
          href="/research"
          className="mt-6 inline-flex items-center gap-2 border border-ink bg-ink px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-paper"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Research
        </Link>
      </div>
    );
  }

  const isSaved = savedPaperIds.has(paper.id);
  const isCompared = comparePapers.some((p) => p.id === paper.id);

  return (
    <div className="bg-paper text-ink">
      {/* Top Breadcrumb Bar */}
      <div className="border-b border-rule bg-ledger">
        <div className="mx-auto flex max-w-editorial flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-10">
          <button
            type="button"
            onClick={() => router.back()}
            className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-muted hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back
          </button>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => toggleComparePaper(paper)}
              className={`inline-flex items-center gap-1 border px-2.5 py-1 font-mono text-[11px] ${
                isCompared ? "border-vermilion bg-vermilion-soft text-vermilion" : "border-rule bg-plate text-ink"
              }`}
            >
              <Scale className="h-3.5 w-3.5" /> {isCompared ? "In Comparison" : "Compare"}
            </button>
            <button
              type="button"
              onClick={() => toggleSavePaper(paper)}
              className={`inline-flex items-center gap-1 border px-2.5 py-1 font-mono text-[11px] ${
                isSaved ? "border-teal bg-teal-soft text-teal" : "border-rule bg-plate text-ink"
              }`}
            >
              {isSaved ? <Check className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
              {isSaved ? "Saved" : "Save Paper"}
            </button>
          </div>
        </div>
      </div>

      {/* Main Split Editorial Layout */}
      <div className="mx-auto grid max-w-editorial grid-cols-1 gap-10 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:px-10 lg:py-14">
        {/* Left Main Reading Column */}
        <div className="space-y-8 lg:col-span-8">
          <div>
            <div className="mb-4 flex flex-wrap items-center gap-2">
              {(paper.categories?.length ? paper.categories : [paper.category]).map((c) => (
                <span
                  key={c}
                  className="border px-2.5 py-0.5 font-mono text-[10px]"
                  style={{ borderColor: paper.categoryColor, color: paper.categoryColor }}
                >
                  {c}
                </span>
              ))}
              {paper.sources.map((s) => (
                <span key={s} className="bg-ledger px-2 py-0.5 font-mono text-[10px] text-ink-muted">
                  {s}
                </span>
              ))}
            </div>

            <h1 className="font-display text-3xl leading-tight sm:text-5xl">{paper.title}</h1>

            <p className="mt-4 text-sm font-medium text-ink">
              {paper.authors.join(", ") || "Authors not listed"}
            </p>
            {paper.affiliations && paper.affiliations.length > 0 && (
              <p className="mt-1 text-xs text-ink-muted">{paper.affiliations.join(" · ")}</p>
            )}

            {/* Primary 3 Actions */}
            <div className="mt-6 flex flex-wrap gap-2.5">
              <a
                href={paper.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 border border-rule bg-plate px-4 py-2.5 text-xs font-medium text-ink hover:border-ink"
              >
                <ExternalLink className="h-3.5 w-3.5" /> View Paper on Web
              </a>
              <button
                type="button"
                onClick={() => setShowPdf((v) => !v)}
                className="btn-wipe inline-flex items-center gap-1.5 border border-ink bg-ink px-4 py-2.5 text-xs font-semibold text-paper transition"
              >
                <FileText className="h-3.5 w-3.5" /> {showPdf ? "Hide PDF Viewer" : "View Open-Access PDF"}
              </button>
              <button
                type="button"
                onClick={() => setSummaryModalOpen(true)}
                className="inline-flex items-center gap-1.5 border border-vermilion bg-vermilion-soft px-4 py-2.5 text-xs font-semibold text-vermilion hover:bg-vermilion hover:text-white"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {summary ? "Open Cached 14-Section Summary" : "Generate 14-Section Summary"}
              </button>
            </div>
          </div>

          {/* Abstract */}
          <div className="border-y border-rule py-6">
            <h2 className="meta-label mb-3 text-ink-muted">Abstract</h2>
            <p className="measure text-[15px] leading-relaxed text-ink">
              {paper.abstract || "No abstract was returned by the source APIs."}
            </p>
          </div>

          {/* Embedded PDF Viewer */}
          {showPdf && (
            <div className="border border-ink bg-plate">
              <div className="flex items-center justify-between border-b border-rule bg-ledger px-4 py-2.5 text-xs">
                <span className="meta-label text-teal">Embedded Open-Access PDF</span>
                {paper.pdfUrl && (
                  <div className="flex items-center gap-3">
                    <a
                      href={`/api/paper/pdf?url=${encodeURIComponent(paper.pdfUrl)}&download=1`}
                      className="inline-flex items-center gap-1 font-mono text-[11px] text-ink hover:text-vermilion"
                    >
                      <Download className="h-3.5 w-3.5" /> Download
                    </a>
                    <a
                      href={paper.pdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono text-[11px] text-cobalt hover:underline"
                    >
                      Original PDF ↗
                    </a>
                  </div>
                )}
              </div>
              {paper.pdfUrl ? (
                <>
                  <iframe
                    src={`/api/paper/pdf?url=${encodeURIComponent(paper.pdfUrl)}`}
                    title={paper.title}
                    className="min-h-[600px] h-[680px] w-full border-0 bg-white"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-rule bg-ledger px-4 py-2 text-[11px] text-ink-muted">
                    <span>Inline PDF rendering depends on your browser&apos;s PDF plugin.</span>
                    <a
                      href={`/api/paper/pdf?url=${encodeURIComponent(paper.pdfUrl)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono text-ink underline underline-offset-4 hover:text-vermilion"
                    >
                      Open proxied PDF in new tab ↗
                    </a>
                  </div>
                </>
              ) : (
                <div className="p-10 text-center">
                  <AlertTriangle className="mx-auto mb-2 h-6 w-6 text-ochre" />
                  <p className="text-sm font-medium text-ink">No legal open-access PDF URL available.</p>
                  <p className="mt-1 text-xs text-ink-muted">
                    Open the official publisher page above to access the full manuscript.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Related Papers */}
          {related.length > 0 && (
            <div>
              <h2 className="meta-label mb-3 text-vermilion">Related Literature</h2>
              <div className="divide-y divide-rule border-y border-rule">
                {related.map((rp) => (
                  <Link
                    key={rp.id}
                    href={`/papers/${encodeURIComponent(rp.id)}`}
                    className="block py-4 transition hover:bg-[#F7F7F8] hover:px-3"
                  >
                    <h3 className="font-display text-xl text-ink">{rp.title}</h3>
                    <p className="mt-1 font-mono text-[11px] text-ink-muted">
                      {rp.year ?? "n.d."} · {rp.venue}
                      {rp.citationCount !== null ? ` · ${rp.citationCount} citations` : ""}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Metadata & Workspace Column */}
        <aside className="space-y-6 lg:col-span-4">
          {/* Bibliographic Facts */}
          <div className="border border-ink bg-plate p-5">
            <h2 className="meta-label mb-4 text-ink-muted">Bibliographic Record</h2>
            <dl className="divide-y divide-rule text-xs">
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-ink-muted">Year</dt>
                <dd className="font-mono font-medium tabular-nums">{paper.year ?? "n.d."}</dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-ink-muted">Venue</dt>
                <dd className="text-right font-medium">{paper.venue}</dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-ink-muted">Citations</dt>
                <dd className="font-mono tabular-nums">
                  {paper.citationCount !== null ? paper.citationCount.toLocaleString() : "N/A"}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-ink-muted">Access</dt>
                <dd className="font-mono text-teal">{paper.pdfUrl ? "Open-Access PDF" : paper.openAccess ? "Open Access" : "Publisher"}</dd>
              </div>
              {paper.doi && (
                <div className="py-2.5">
                  <dt className="text-ink-muted mb-1">DOI</dt>
                  <dd>
                    <a
                      href={`https://doi.org/${paper.doi}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="break-all font-mono text-[11px] text-cobalt underline underline-offset-4"
                    >
                      {paper.doi}
                    </a>
                  </dd>
                </div>
              )}
            </dl>
          </div>

          {/* Linked Datasets */}
          {paper.associatedDatasets && paper.associatedDatasets.length > 0 && (
            <div className="border border-rule bg-plate p-5">
              <h2 className="meta-label mb-3 flex items-center gap-1.5 text-teal">
                <Database className="h-3.5 w-3.5" /> Mentioned Datasets
              </h2>
              <div className="flex flex-wrap gap-2">
                {paper.associatedDatasets.map((ds) => (
                  <Link
                    key={ds}
                    href={`/datasets?q=${encodeURIComponent(ds)}`}
                    className="border border-teal/40 bg-teal-soft px-2.5 py-1 font-mono text-xs text-teal hover:bg-teal hover:text-white"
                  >
                    {ds} ↗
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Citation Export */}
          <div className="border border-rule bg-plate p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="meta-label text-ink-muted">Export Citation</h2>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(formatCitation(paper, citeFmt));
                  setCopiedCite(true);
                  setTimeout(() => setCopiedCite(false), 1800);
                }}
                className="inline-flex items-center gap-1 font-mono text-[10px] text-vermilion hover:underline"
              >
                <Copy className="h-3 w-3" /> {copiedCite ? "Copied!" : "Copy"}
              </button>
            </div>
            <div className="mb-2 flex flex-wrap gap-1">
              {(["bibtex", "apa", "ieee", "mla", "ris"] as CitationFormat[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setCiteFmt(f)}
                  className={`border px-2 py-0.5 font-mono text-[10px] uppercase ${
                    citeFmt === f ? "border-ink bg-ink text-paper" : "border-rule text-ink-muted"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
            <pre className="overflow-x-auto whitespace-pre-wrap border border-rule bg-ledger p-2.5 font-mono text-[10.5px] leading-relaxed">
              {formatCitation(paper, citeFmt)}
            </pre>
          </div>

          {/* Research Collections */}
          {user && collections.length > 0 && (
            <div className="border border-rule bg-plate p-5">
              <h2 className="meta-label mb-3 flex items-center gap-1.5 text-ink-muted">
                <FolderPlus className="h-3.5 w-3.5" /> Collections
              </h2>
              <div className="space-y-1.5">
                {collections.map((col) => {
                  const inside = col.paperIds.includes(paper.id);
                  return (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() => handleToggleCollection(col.id)}
                      className={`flex w-full items-center justify-between border px-3 py-2 text-xs transition ${
                        inside ? "border-teal bg-teal-soft text-teal font-medium" : "border-rule text-ink hover:border-ink"
                      }`}
                    >
                      <span className="truncate">{col.name}</span>
                      <span className="font-mono text-[10px]">{inside ? "✓" : "+"}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Persistent Research Notes */}
          <div className="border border-rule bg-plate p-5">
            <h2 className="meta-label mb-3 text-ink-muted">Private Research Notes</h2>
            {user ? (
              <>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={5}
                  placeholder="Write takeaways, questions, or comparison notes for this paper…"
                  className="w-full border border-rule bg-paper p-3 text-xs leading-relaxed text-ink focus:border-ink focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleSaveNote}
                  disabled={noteSaving}
                  className="mt-2 inline-flex w-full items-center justify-center gap-1.5 border border-ink bg-ink py-2 text-xs font-semibold text-paper hover:bg-vermilion hover:border-vermilion disabled:opacity-50"
                >
                  <Save className="h-3.5 w-3.5" /> {noteSaving ? "Saving…" : "Save Note"}
                </button>
              </>
            ) : (
              <div className="text-xs text-ink-muted">
                <p>Sign in to keep private notes synced with this paper.</p>
                <button
                  type="button"
                  onClick={() => openAuth("login")}
                  className="mt-2 font-mono text-[11px] font-medium text-vermilion underline underline-offset-4"
                >
                  Sign in →
                </button>
              </div>
            )}
          </div>
        </aside>
      </div>

      <SummaryModal
        paper={summaryModalOpen ? paper : null}
        onClose={() => setSummaryModalOpen(false)}
        onOpenInApp={() => setShowPdf(true)}
      />
    </div>
  );
}
