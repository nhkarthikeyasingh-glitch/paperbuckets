"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, X, Scale, Download } from "lucide-react";
import type {
  PaperItem,
  DatasetItem,
  ResearchCollection,
  UserSession,
  CitationFormat,
} from "@/lib/types";
import { exportMultipleCitations } from "@/lib/citations";
import { usePathname } from "next/navigation";
import AuthModal from "./AuthModal";
import SiteHeader from "./SiteHeader";
import SiteFooter from "./SiteFooter";
import AtomIntro from "./AtomIntro";

interface AppContextValue {
  user: UserSession | null;
  authReady: boolean;
  theme: "dark" | "light";
  toggleTheme: () => void;
  replayIntro: () => void;
  savedPaperIds: Set<string>;
  savedDatasetIds: Set<string>;
  collections: ResearchCollection[];
  comparePapers: PaperItem[];
  openAuth: (mode?: "login" | "signup") => void;
  setUserSession: (user: UserSession | null) => void;
  logout: () => Promise<void>;
  toggleSavePaper: (paper: PaperItem) => Promise<void>;
  toggleSaveDataset: (dataset: DatasetItem) => Promise<void>;
  toggleComparePaper: (paper: PaperItem) => void;
  clearCompare: () => void;
  openCompareDrawer: () => void;
  refreshLibrary: () => Promise<void>;
  toast: (message: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}

export default function AppProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [user, setUser] = useState<UserSession | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [introVisible, setIntroVisible] = useState(false);
  const [introPlayToken, setIntroPlayToken] = useState(0);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "signup">("signup");

  const [savedPaperIds, setSavedPaperIds] = useState<Set<string>>(new Set());
  const [savedDatasetIds, setSavedDatasetIds] = useState<Set<string>>(new Set());
  const [collections, setCollections] = useState<ResearchCollection[]>([]);

  const [comparePapers, setComparePapers] = useState<PaperItem[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [compareCiteFmt, setCompareCiteFmt] = useState<CitationFormat>("bibtex");
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const toast = useCallback((message: string) => {
    setToastMsg(message);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 3200);
    return () => clearTimeout(t);
  }, [toastMsg]);

  // Sync theme from DOM / localStorage + global pointer-tracked glass spotlight
  useEffect(() => {
    try {
      const current = document.documentElement.getAttribute("data-theme");
      const saved = localStorage.getItem("pb_theme");
      const initial = saved === "light" || saved === "dark" ? saved : current === "light" ? "light" : "dark";
      setTheme(initial);
      document.documentElement.setAttribute("data-theme", initial);
    } catch {
      // ignore
    }

    // Play roaming-atoms intro once per session when entering on home page
    try {
      const seen = sessionStorage.getItem("pb_intro_seen");
      if (!seen && window.location.pathname === "/") {
        setIntroVisible(true);
        setIntroPlayToken(1);
      }
    } catch {
      // ignore
    }

    let raf = 0;
    const onPointer = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      const card = target?.closest?.(".pb-glass, .pb-glass-panel") as HTMLElement | null;
      if (!card) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${((e.clientX - rect.left) / Math.max(1, rect.width)) * 100}%`);
        card.style.setProperty("--my", `${((e.clientY - rect.top) / Math.max(1, rect.height)) * 100}%`);
      });
    };
    window.addEventListener("pointermove", onPointer, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onPointer);
    };
  }, []);

  // Re-ensure theme attr stays in sync on route changes
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [pathname, theme]);

  const toggleTheme = useCallback(() => {
    const next: "dark" | "light" = theme === "dark" ? "light" : "dark";
    const apply = () => {
      setTheme(next);
      document.documentElement.setAttribute("data-theme", next);
      try {
        localStorage.setItem("pb_theme", next);
      } catch {
        // ignore
      }
    };
    const doc = document as Document & { startViewTransition?: (cb: () => void) => void };
    if (typeof doc.startViewTransition === "function") {
      doc.startViewTransition(apply);
    } else {
      apply();
    }
  }, [theme]);

  const replayIntro = useCallback(() => {
    setIntroPlayToken((n) => n + 1);
    setIntroVisible(true);
  }, []);

  const refreshLibrary = useCallback(async () => {
    try {
      const [pRes, dRes, cRes] = await Promise.all([
        fetch("/api/user/saved"),
        fetch("/api/user/saved-datasets"),
        fetch("/api/user/collections"),
      ]);
      if (pRes.ok) {
        const pd = await pRes.json();
        setSavedPaperIds(new Set((pd.papers || []).map((p: any) => p.paperId || p.paper_id)));
      }
      if (dRes.ok) {
        const dd = await dRes.json();
        setSavedDatasetIds(new Set((dd.datasets || []).map((d: any) => d.datasetId || d.dataset_id)));
      }
      if (cRes.ok) {
        const cd = await cRes.json();
        setCollections(cd.collections || []);
      }
    } catch {
      // non-fatal
    }
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/auth/me");
        if (res.ok) {
          const data = await res.json();
          if (data.authenticated && data.user) {
            setUser(data.user);
            await refreshLibrary();
          }
        }
      } catch {
        // non-fatal
      } finally {
        setAuthReady(true);
      }
    })();
  }, [refreshLibrary]);

  // Persist compare tray in sessionStorage safely
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("pb_compare");
      if (raw) setComparePapers(JSON.parse(raw));
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem("pb_compare", JSON.stringify(comparePapers));
    } catch {
      // ignore
    }
  }, [comparePapers]);

  const openAuth = useCallback((mode: "login" | "signup" = "signup") => {
    setAuthMode(mode);
    setAuthOpen(true);
  }, []);

  const setUserSession = useCallback(
    (next: UserSession | null) => {
      setUser(next);
      if (next) {
        refreshLibrary();
      } else {
        setSavedPaperIds(new Set());
        setSavedDatasetIds(new Set());
        setCollections([]);
      }
    },
    [refreshLibrary]
  );

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUserSession(null);
    toast("Signed out cleanly.");
  }, [setUserSession, toast]);

  const toggleSavePaper = useCallback(
    async (paper: PaperItem) => {
      if (!user) {
        openAuth("signup");
        return;
      }
      const already = savedPaperIds.has(paper.id);
      if (already) {
        const res = await fetch(`/api/user/saved?paperId=${encodeURIComponent(paper.id)}`, {
          method: "DELETE",
        });
        if (res.ok) {
          setSavedPaperIds((prev) => {
            const n = new Set(prev);
            n.delete(paper.id);
            return n;
          });
          toast("Removed from library.");
        }
      } else {
        const res = await fetch("/api/user/saved", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            paperId: paper.id,
            title: paper.title,
            authors: paper.authors,
            year: paper.year,
            venue: paper.venue,
            doi: paper.doi,
            url: paper.url,
            pdfUrl: paper.pdfUrl,
            category: paper.category,
            abstract: paper.abstract,
            citationCount: paper.citationCount,
            sources: paper.sources,
            openAccess: paper.openAccess,
          }),
        });
        if (res.ok) {
          setSavedPaperIds((prev) => new Set(prev).add(paper.id));
          toast(`Saved under “${paper.category}”.`);
        }
      }
    },
    [user, savedPaperIds, openAuth, toast]
  );

  const toggleSaveDataset = useCallback(
    async (dataset: DatasetItem) => {
      if (!user) {
        openAuth("signup");
        return;
      }
      const already = savedDatasetIds.has(dataset.id);
      if (already) {
        const res = await fetch(
          `/api/user/saved-datasets?datasetId=${encodeURIComponent(dataset.id)}`,
          { method: "DELETE" }
        );
        if (res.ok) {
          setSavedDatasetIds((prev) => {
            const n = new Set(prev);
            n.delete(dataset.id);
            return n;
          });
          toast("Dataset removed from library.");
        }
      } else {
        const res = await fetch("/api/user/saved-datasets", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            datasetId: dataset.id,
            name: dataset.name,
            description: dataset.description,
            source: dataset.source,
            dataType: dataset.dataType,
            mlTask: dataset.mlTask,
            license: dataset.license,
            url: dataset.url,
            downloadUrl: dataset.downloadUrl,
          }),
        });
        if (res.ok) {
          setSavedDatasetIds((prev) => new Set(prev).add(dataset.id));
          toast("Dataset saved to your library.");
        }
      }
    },
    [user, savedDatasetIds, openAuth, toast]
  );

  const toggleComparePaper = useCallback(
    (paper: PaperItem) => {
      setComparePapers((prev) => {
        if (prev.some((p) => p.id === paper.id)) {
          toast("Removed from comparison.");
          return prev.filter((p) => p.id !== paper.id);
        }
        if (prev.length >= 4) {
          toast("Compare up to 4 papers at a time.");
          return prev;
        }
        toast(`Added to comparison (${prev.length + 1}/4).`);
        return [...prev, paper];
      });
    },
    [toast]
  );

  const clearCompare = useCallback(() => setComparePapers([]), []);

  const downloadCompareCitations = () => {
    const content = exportMultipleCitations(comparePapers, compareCiteFmt);
    const ext = compareCiteFmt === "bibtex" ? "bib" : compareCiteFmt === "ris" ? "ris" : "txt";
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `paperbuckets-citations.${ext}`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast(`Exported ${comparePapers.length} citations as .${ext}`);
  };

  return (
    <AppContext.Provider
      value={{
        user,
        authReady,
        theme,
        toggleTheme,
        replayIntro,
        savedPaperIds,
        savedDatasetIds,
        collections,
        comparePapers,
        openAuth,
        setUserSession,
        logout,
        toggleSavePaper,
        toggleSaveDataset,
        toggleComparePaper,
        clearCompare,
        openCompareDrawer: () => setCompareOpen(true),
        refreshLibrary,
        toast,
      }}
    >
      {introVisible && (
        <AtomIntro
          theme={theme}
          playToken={introPlayToken}
          onComplete={() => setIntroVisible(false)}
        />
      )}

      <div className="flex min-h-screen flex-col">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </div>

      {/* Floating Comparison Bar when 1+ papers queued */}
      <AnimatePresence>
        {comparePapers.length > 0 && !compareOpen && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="pb-glass fixed bottom-5 left-1/2 z-40 flex -translate-x-1/2 items-center gap-4 rounded-full border border-rule-strong px-5 py-2.5 text-ink"
          >
            <span className="meta-label flex items-center gap-2 text-ink">
              <Scale className="h-3.5 w-3.5 text-vermilion" />
              {comparePapers.length} {comparePapers.length === 1 ? "Paper" : "Papers"} Selected
            </span>
            <button
              onClick={() => setCompareOpen(true)}
              className="rounded-full bg-vermilion px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] transition hover:opacity-90"
            >
              Compare Matrix
            </button>
            <button
              onClick={clearCompare}
              className="text-xs text-ink-muted transition hover:text-ink"
              aria-label="Clear comparison"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Side-by-Side Comparison Drawer */}
      <AnimatePresence>
        {compareOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-[#0A0A0A]/70 p-0 backdrop-blur-[2px] md:items-center md:p-6"
            onClick={() => setCompareOpen(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Paper Comparison Matrix"
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[88vh] w-full max-w-6xl flex-col border border-ink bg-paper text-ink"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink px-6 py-4">
                <div>
                  <span className="meta-label text-vermilion">Comparative Matrix</span>
                  <h2 className="font-display text-2xl">
                    Side-by-Side Literature Comparison ({comparePapers.length}/4)
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={compareCiteFmt}
                    onChange={(e) => setCompareCiteFmt(e.target.value as CitationFormat)}
                    className="border border-rule bg-plate px-2.5 py-1.5 font-mono text-xs text-ink"
                  >
                    <option value="bibtex">BibTeX</option>
                    <option value="apa">APA 7th</option>
                    <option value="ieee">IEEE</option>
                    <option value="mla">MLA 9th</option>
                    <option value="ris">RIS</option>
                  </select>
                  <button
                    onClick={downloadCompareCitations}
                    disabled={comparePapers.length === 0}
                    className="inline-flex items-center gap-1.5 border border-ink bg-ink px-3 py-1.5 text-xs font-medium text-paper transition hover:bg-vermilion hover:border-vermilion disabled:opacity-40"
                  >
                    <Download className="h-3.5 w-3.5" /> Export All
                  </button>
                  <button
                    onClick={() => setCompareOpen(false)}
                    className="border border-rule p-1.5 text-ink hover:border-ink"
                    aria-label="Close comparison"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-auto p-6">
                {comparePapers.length === 0 ? (
                  <p className="py-12 text-center text-sm text-ink-muted">
                    Select “Compare” on up to 4 papers to inspect methods, venues, years, and open-access status side by side.
                  </p>
                ) : (
                  <table className="w-full min-w-[700px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-ink">
                        <th className="meta-label w-36 py-3 pr-4 text-ink-muted">Attribute</th>
                        {comparePapers.map((p) => (
                          <th key={p.id} className="align-top py-3 px-4">
                            <div className="flex items-start justify-between gap-2">
                              <span className="font-display text-lg leading-snug font-normal text-ink">
                                {p.title}
                              </span>
                              <button
                                onClick={() => toggleComparePaper(p)}
                                className="shrink-0 text-ink-muted hover:text-vermilion"
                                aria-label="Remove paper from comparison"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-rule text-[13px]">
                      <tr>
                        <td className="meta-label py-3 pr-4 text-ink-muted">Authors</td>
                        {comparePapers.map((p) => (
                          <td key={p.id} className="py-3 px-4 text-ink">
                            {p.authors.slice(0, 4).join(", ") || "Not listed"}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="meta-label py-3 pr-4 text-ink-muted">Year / Venue</td>
                        {comparePapers.map((p) => (
                          <td key={p.id} className="py-3 px-4 tabular-nums">
                            <strong>{p.year ?? "n.d."}</strong> · {p.venue}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="meta-label py-3 pr-4 text-ink-muted">Sub-Approach</td>
                        {comparePapers.map((p) => (
                          <td key={p.id} className="py-3 px-4">
                            <div className="flex flex-wrap gap-1.5">
                              {(p.categories?.length ? p.categories : [p.category]).map((c) => (
                                <span
                                  key={c}
                                  className="border border-rule bg-ledger px-2 py-0.5 font-mono text-[11px]"
                                >
                                  {c}
                                </span>
                              ))}
                            </div>
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="meta-label py-3 pr-4 text-ink-muted">Citations</td>
                        {comparePapers.map((p) => (
                          <td key={p.id} className="py-3 px-4 font-mono tabular-nums">
                            {p.citationCount !== null ? p.citationCount.toLocaleString() : "—"}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="meta-label py-3 pr-4 text-ink-muted">Open Access</td>
                        {comparePapers.map((p) => (
                          <td key={p.id} className="py-3 px-4">
                            {p.pdfUrl ? (
                              <a
                                href={p.pdfUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-mono text-xs text-teal underline underline-offset-4"
                              >
                                PDF Available ↗
                              </a>
                            ) : p.openAccess ? (
                              <span className="font-mono text-xs text-teal">Open Access</span>
                            ) : (
                              <span className="font-mono text-xs text-ink-muted">Publisher page</span>
                            )}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="meta-label py-3 pr-4 text-ink-muted">Abstract</td>
                        {comparePapers.map((p) => (
                          <td key={p.id} className="py-3 px-4 text-ink-muted leading-relaxed">
                            {p.abstract ? p.abstract.slice(0, 320) + (p.abstract.length > 320 ? "…" : "") : "No abstract indexed."}
                          </td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Editorial Toast Notification */}
      <AnimatePresence>
        {toastMsg && (
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 20, opacity: 0 }}
            className="pb-glass fixed bottom-6 right-6 z-[70] flex items-center gap-2.5 rounded-full border border-rule-strong px-4 py-2.5 text-xs font-medium text-ink"
          >
            <Check className="h-3.5 w-3.5 text-teal" />
            <span>{toastMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Auth Modal */}
      <AuthModal
        isOpen={authOpen}
        initialMode={authMode}
        onClose={() => setAuthOpen(false)}
        onSuccess={(u) => {
          setUserSession(u);
          toast(`Signed in as ${u.email}`);
        }}
      />
    </AppContext.Provider>
  );
}
