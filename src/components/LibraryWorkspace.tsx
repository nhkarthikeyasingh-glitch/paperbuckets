"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Trash2,
  ExternalLink,
  Plus,
  Download,
  Loader2,
  FolderOpen,
  ArrowUpRight,
} from "lucide-react";
import type {
  SavedPaperRecord,
  SavedDatasetRecord,
  SearchHistoryItem,
  PaperNote,
} from "@/lib/types";
import { exportMultipleCitations } from "@/lib/citations";
import { useApp } from "./AppProvider";

type LibraryTab = "papers" | "datasets" | "collections" | "notes" | "history";

export default function LibraryWorkspace() {
  const { user, authReady, openAuth, collections, refreshLibrary, toast } = useApp();
  const [tab, setTab] = useState<LibraryTab>("papers");
  const [loading, setLoading] = useState(false);

  const [papers, setPapers] = useState<SavedPaperRecord[]>([]);
  const [datasets, setDatasets] = useState<SavedDatasetRecord[]>([]);
  const [history, setHistory] = useState<SearchHistoryItem[]>([]);
  const [notes, setNotes] = useState<PaperNote[]>([]);

  const [newColName, setNewColName] = useState("");
  const [newColDesc, setNewColDesc] = useState("");

  const loadAll = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [pRes, dRes, hRes, nRes] = await Promise.all([
        fetch("/api/user/saved"),
        fetch("/api/user/saved-datasets"),
        fetch("/api/user/history"),
        fetch("/api/user/notes"),
      ]);
      if (pRes.ok) setPapers((await pRes.json()).papers || []);
      if (dRes.ok) setDatasets((await dRes.json()).datasets || []);
      if (hRes.ok) setHistory((await hRes.json()).history || []);
      if (nRes.ok) setNotes((await nRes.json()).notes || []);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const removePaper = async (paperId: string) => {
    await fetch(`/api/user/saved?paperId=${encodeURIComponent(paperId)}`, { method: "DELETE" });
    setPapers((prev) => prev.filter((p) => p.paperId !== paperId));
    refreshLibrary();
    toast("Paper removed.");
  };

  const removeDataset = async (datasetId: string) => {
    await fetch(`/api/user/saved-datasets?datasetId=${encodeURIComponent(datasetId)}`, {
      method: "DELETE",
    });
    setDatasets((prev) => prev.filter((d) => d.datasetId !== datasetId));
    refreshLibrary();
    toast("Dataset removed.");
  };

  const createCol = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newColName.trim()) return;
    const res = await fetch("/api/user/collections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newColName.trim(), description: newColDesc.trim() }),
    });
    if (res.ok) {
      setNewColName("");
      setNewColDesc("");
      await refreshLibrary();
      toast("Collection created.");
    }
  };

  const removeCol = async (id: string) => {
    await fetch(`/api/user/collections?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    await refreshLibrary();
    toast("Collection deleted.");
  };

  const removeNote = async (paperId: string) => {
    await fetch(`/api/user/notes?paperId=${encodeURIComponent(paperId)}`, { method: "DELETE" });
    setNotes((prev) => prev.filter((n) => n.paperId !== paperId));
    toast("Note deleted.");
  };

  const removeHistory = async (id: string) => {
    await fetch(`/api/user/history?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    setHistory((prev) => prev.filter((h) => h.id !== id));
  };

  const clearHistory = async () => {
    await fetch("/api/user/history?clearAll=true", { method: "DELETE" });
    setHistory([]);
    toast("Search history cleared.");
  };

  const exportBib = () => {
    const formatted = exportMultipleCitations(
      papers.map((p) => ({
        title: p.title,
        authors: p.authors ? p.authors.split(",").map((s) => s.trim()) : [],
        year: p.year,
        venue: p.venue,
        doi: p.doi,
        url: p.url,
      })),
      "bibtex"
    );
    const blob = new Blob([formatted], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "paperbuckets-library.bib";
    a.click();
    URL.revokeObjectURL(a.href);
    toast(`Exported ${papers.length} papers to BibTeX.`);
  };

  if (!authReady) {
    return (
      <div className="mx-auto max-w-editorial px-4 py-20 font-mono text-xs text-ink-muted">
        Checking session…
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <span className="meta-label text-vermilion">Private Research Workspace</span>
        <h1 className="display-chapter mt-3">Sign in to organize your library</h1>
        <p className="measure mx-auto mt-4 text-sm leading-relaxed text-ink-muted">
          Searching papers and exploring datasets is always free without an account. Sign in or
          register to keep saved papers, datasets, custom collections, reading notes, and search
          history isolated to your private account.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => openAuth("signup")}
            className="btn-wipe border border-ink bg-ink px-6 py-3 text-xs font-semibold uppercase tracking-widest text-paper transition"
          >
            Create Account
          </button>
          <button
            type="button"
            onClick={() => openAuth("login")}
            className="border border-ink bg-plate px-6 py-3 text-xs font-semibold uppercase tracking-widest text-ink"
          >
            Sign In
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-paper text-ink">
      <section className="pb-grid-bg border-b border-rule bg-ledger/60">
        <div className="mx-auto max-w-editorial px-4 py-10 sm:px-6 lg:px-10">
          <span className="meta-label text-vermilion">Personal Archive</span>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
            <h1 className="display-chapter">My Library</h1>
            <span className="font-mono text-xs text-ink-muted">{user.email}</span>
          </div>

          <div className="mt-8 flex gap-1 overflow-x-auto border-b border-rule no-scrollbar">
            {(
              [
                ["papers", `Saved Papers (${papers.length})`],
                ["datasets", `Saved Datasets (${datasets.length})`],
                ["collections", `Collections (${collections.length})`],
                ["notes", `Notes (${notes.length})`],
                ["history", `History (${history.length})`],
              ] as [LibraryTab, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`shrink-0 border-b-2 px-4 py-2.5 font-mono text-[11px] uppercase tracking-wider transition ${
                  tab === id
                    ? "border-vermilion text-ink font-semibold"
                    : "border-transparent text-ink-muted hover:text-ink"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-editorial px-4 py-8 sm:px-6 lg:px-10">
        {loading && (
          <div className="py-16 text-center">
            <Loader2 className="mx-auto h-6 w-6 animate-spin text-vermilion" />
          </div>
        )}

        {!loading && tab === "papers" && (
          <div>
            {papers.length > 0 && (
              <div className="mb-4 flex justify-end">
                <button
                  type="button"
                  onClick={exportBib}
                  className="inline-flex items-center gap-1.5 border border-ink bg-plate px-3 py-1.5 font-mono text-[11px] text-ink hover:bg-ink hover:text-paper"
                >
                  <Download className="h-3.5 w-3.5" /> Export Library (.bib)
                </button>
              </div>
            )}
            {papers.length === 0 ? (
              <p className="border border-dashed border-ink p-12 text-center text-sm text-ink-muted">
                No saved papers yet. Visit{" "}
                <Link href="/research" className="text-vermilion underline">Research</Link> to save works.
              </p>
            ) : (
              <div className="divide-y divide-rule border border-rule bg-plate">
                {papers.map((p) => (
                  <div key={p.id} className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                    <div className="min-w-0">
                      <span className="meta-label text-[10px] text-vermilion">{p.category}</span>
                      <h3 className="mt-1 font-display text-xl text-ink">
                        <Link href={`/papers/${encodeURIComponent(p.paperId)}`} className="hover:text-vermilion">
                          {p.title}
                        </Link>
                      </h3>
                      <p className="mt-1 truncate text-xs text-ink-muted">
                        {p.authors} · {p.year ?? "n.d."} · {p.venue}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <a
                        href={p.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="border border-rule p-2 text-ink hover:border-ink"
                        aria-label="Open paper"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                      <button
                        type="button"
                        onClick={() => removePaper(p.paperId)}
                        className="border border-rule p-2 text-ink-muted hover:border-vermilion hover:text-vermilion"
                        aria-label="Remove saved paper"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {!loading && tab === "datasets" && (
          datasets.length === 0 ? (
            <p className="border border-dashed border-ink p-12 text-center text-sm text-ink-muted">
              No saved datasets yet. Explore the{" "}
              <Link href="/datasets" className="text-teal underline">Dataset Observatory</Link>.
            </p>
          ) : (
            <div className="divide-y divide-rule border border-rule bg-plate">
              {datasets.map((d) => (
                <div key={d.id} className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <span className="meta-label text-[10px] text-teal">
                      {d.source} · {d.dataType} · {d.mlTask}
                    </span>
                    <h3 className="mt-1 font-display text-xl text-ink">{d.name}</h3>
                    <p className="mt-1 line-clamp-2 text-xs text-ink-muted">{d.description}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <a
                      href={d.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="border border-rule p-2 text-ink hover:border-ink"
                      aria-label="Open dataset"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={() => removeDataset(d.datasetId)}
                      className="border border-rule p-2 text-ink-muted hover:border-vermilion hover:text-vermilion"
                      aria-label="Remove saved dataset"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {!loading && tab === "collections" && (
          <div className="space-y-6">
            <form onSubmit={createCol} className="grid grid-cols-1 gap-3 border border-ink bg-ledger p-5 sm:grid-cols-12">
              <input
                type="text"
                required
                value={newColName}
                onChange={(e) => setNewColName(e.target.value)}
                placeholder="New collection name (e.g. Thesis Ch. 2)"
                className="border border-rule bg-plate px-3 py-2 text-sm text-ink sm:col-span-4 focus:border-ink focus:outline-none"
              />
              <input
                type="text"
                value={newColDesc}
                onChange={(e) => setNewColDesc(e.target.value)}
                placeholder="Short description (optional)"
                className="border border-rule bg-plate px-3 py-2 text-sm text-ink sm:col-span-5 focus:border-ink focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 border border-ink bg-ink px-4 py-2 text-xs font-semibold uppercase tracking-wider text-paper sm:col-span-3 hover:bg-vermilion hover:border-vermilion"
              >
                <Plus className="h-3.5 w-3.5" /> Create Collection
              </button>
            </form>

            {collections.length === 0 ? (
              <p className="border border-dashed border-ink p-10 text-center text-sm text-ink-muted">
                No custom collections yet. Create one above, then assign papers from any paper detail folio.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {collections.map((c) => (
                  <div key={c.id} className="border border-rule bg-plate p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="meta-label flex items-center gap-1.5 text-ink-muted">
                          <FolderOpen className="h-3.5 w-3.5 text-vermilion" />
                          {c.itemCount} paper{c.itemCount === 1 ? "" : "s"}
                        </span>
                        <h3 className="mt-1 font-display text-2xl">{c.name}</h3>
                        {c.description && <p className="mt-1 text-xs text-ink-muted">{c.description}</p>}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeCol(c.id)}
                        className="text-ink-muted hover:text-vermilion"
                        aria-label="Delete collection"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {!loading && tab === "notes" && (
          notes.length === 0 ? (
            <p className="border border-dashed border-ink p-12 text-center text-sm text-ink-muted">
              No reading notes yet. Open any paper&apos;s detail folio to write private notes.
            </p>
          ) : (
            <div className="divide-y divide-rule border border-rule bg-plate">
              {notes.map((n) => (
                <div key={n.id} className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <Link
                      href={`/papers/${encodeURIComponent(n.paperId)}`}
                      className="font-display text-xl text-ink hover:text-vermilion"
                    >
                      {n.paperTitle || n.paperId}
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeNote(n.paperId)}
                      className="text-ink-muted hover:text-vermilion"
                      aria-label="Delete note"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-ink-muted">
                    {n.content}
                  </p>
                  <p className="meta-label mt-3 text-[9px] text-ink-muted">
                    Updated {new Date(n.updatedAt).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          )
        )}

        {!loading && tab === "history" && (
          <div>
            {history.length > 0 && (
              <div className="mb-4 flex justify-end">
                <button
                  type="button"
                  onClick={clearHistory}
                  className="border border-vermilion/40 bg-vermilion-soft px-3 py-1.5 font-mono text-[11px] text-vermilion hover:bg-vermilion hover:text-[var(--accent-contrast)]"
                >
                  Clear All History
                </button>
              </div>
            )}
            {history.length === 0 ? (
              <p className="border border-dashed border-ink p-12 text-center text-sm text-ink-muted">
                No search history recorded yet.
              </p>
            ) : (
              <div className="divide-y divide-rule border border-rule bg-plate">
                {history.map((h) => {
                  const href =
                    h.searchType === "dataset"
                      ? `/datasets?q=${encodeURIComponent(h.query)}`
                      : `/research?q=${encodeURIComponent(h.query)}`;
                  return (
                    <div key={h.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                      <div>
                        <span
                          className={`meta-label text-[9px] ${
                            h.searchType === "dataset" ? "text-teal" : "text-vermilion"
                          }`}
                        >
                          {h.searchType === "dataset" ? "Dataset Search" : "Paper Search"} ·{" "}
                          {new Date(h.createdAt).toLocaleDateString()}
                        </span>
                        <Link href={href} className="mt-0.5 flex items-center gap-1.5 font-display text-xl hover:text-vermilion">
                          “{h.query}” <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-xs text-ink-muted tabular-nums">
                          {h.resultCount} results
                        </span>
                        <button
                          type="button"
                          onClick={() => removeHistory(h.id)}
                          className="text-ink-muted hover:text-vermilion"
                          aria-label="Delete history entry"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
