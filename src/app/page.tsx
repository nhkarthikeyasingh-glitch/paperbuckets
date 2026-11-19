"use client";

import React, { useState, useEffect } from "react";
import Sidebar, { NavTab } from "@/components/Sidebar";
import HomeView from "@/components/HomeView";
import PapersView from "@/components/PapersView";
import DatasetsView from "@/components/DatasetsView";
import LibraryView from "@/components/LibraryView";
import HistoryView from "@/components/HistoryView";
import SettingsView from "@/components/SettingsView";
import AuthModal from "@/components/AuthModal";
import InAppReaderModal from "@/components/InAppReaderModal";
import SummaryModal from "@/components/SummaryModal";
import DatasetDetailModal from "@/components/DatasetDetailModal";
import { PaperItem, DatasetItem } from "@/lib/types";
import {
  Menu,
  BookOpen,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Bookmark,
  Database,
  Search,
} from "lucide-react";

export default function MasterPaperBucketsApp() {
  // Navigation & Layout
  const [currentTab, setCurrentTab] = useState<NavTab>("home");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  // Cross-view query passing
  const [paperSearchQuery, setPaperSearchQuery] = useState("solar car");
  const [datasetSearchQuery, setDatasetSearchQuery] = useState("bone fracture");

  // Authentication State
  const [currentUser, setCurrentUser] = useState<{ id: string; email: string } | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");

  // User Saved State Tracking
  const [savedPaperIds, setSavedPaperIds] = useState<Set<string>>(new Set());
  const [savedDatasetIds, setSavedDatasetIds] = useState<Set<string>>(new Set());
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Active Modals for Library or Cross-View Actions
  const [activeReaderPaper, setActiveReaderPaper] = useState<PaperItem | null>(null);
  const [activeSummaryPaper, setActiveSummaryPaper] = useState<PaperItem | null>(null);
  const [activeDatasetDetail, setActiveDatasetDetail] = useState<DatasetItem | null>(null);

  useEffect(() => {
    checkCurrentUser();
  }, []);

  const checkCurrentUser = async () => {
    try {
      const res = await fetch("/api/auth/me");
      if (res.ok) {
        const data = await res.json();
        if (data.authenticated && data.user) {
          setCurrentUser(data.user);
          loadUserSavedItems();
        }
      }
    } catch {
      // non-fatal
    }
  };

  const loadUserSavedItems = async () => {
    try {
      const [papersRes, datasetsRes] = await Promise.all([
        fetch("/api/user/saved"),
        fetch("/api/user/saved-datasets"),
      ]);
      if (papersRes.ok) {
        const pData = await papersRes.json();
        if (Array.isArray(pData.papers)) {
          setSavedPaperIds(new Set(pData.papers.map((p: any) => p.paper_id || p.paperId)));
        }
      }
      if (datasetsRes.ok) {
        const dData = await datasetsRes.json();
        if (Array.isArray(dData.datasets)) {
          setSavedDatasetIds(new Set(dData.datasets.map((d: any) => d.dataset_id || d.datasetId)));
        }
      }
    } catch {
      // ignore
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  };

  // Save / Toggle Paper
  const handleSavePaper = async (paper: PaperItem) => {
    if (!currentUser) {
      setAuthMode("signup");
      setAuthModalOpen(true);
      return;
    }

    const isSaved = savedPaperIds.has(paper.id);
    if (isSaved) {
      await fetch(`/api/user/saved?paperId=${encodeURIComponent(paper.id)}`, { method: "DELETE" });
      setSavedPaperIds((prev) => {
        const next = new Set(prev);
        next.delete(paper.id);
        return next;
      });
      showToast("Paper removed from library");
    } else {
      await fetch("/api/user/saved", {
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
        }),
      });
      setSavedPaperIds((prev) => new Set(prev).add(paper.id));
      showToast(`Saved to ${paper.category} bucket!`);
    }
  };

  // Save / Toggle Dataset
  const handleSaveDataset = async (dataset: DatasetItem) => {
    if (!currentUser) {
      setAuthMode("signup");
      setAuthModalOpen(true);
      return;
    }

    const isSaved = savedDatasetIds.has(dataset.id);
    if (isSaved) {
      await fetch(`/api/user/saved-datasets?datasetId=${encodeURIComponent(dataset.id)}`, {
        method: "DELETE",
      });
      setSavedDatasetIds((prev) => {
        const next = new Set(prev);
        next.delete(dataset.id);
        return next;
      });
      showToast("Dataset removed from library");
    } else {
      await fetch("/api/user/saved-datasets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          datasetId: dataset.id,
          name: dataset.name,
          description: dataset.description,
          source: dataset.source,
          dataType: dataset.dataType,
          mlTask: dataset.mlTask,
          url: dataset.url,
          downloadUrl: dataset.downloadUrl,
        }),
      });
      setSavedDatasetIds((prev) => new Set(prev).add(dataset.id));
      showToast(`Dataset saved to your library!`);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setCurrentUser(null);
    setSavedPaperIds(new Set());
    setSavedDatasetIds(new Set());
    showToast("Signed out successfully");
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#090d16] text-slate-100">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center space-x-2.5 rounded-xl border border-blue-500/30 bg-[#0f172a] px-4 py-3 text-xs font-semibold text-white shadow-2xl animate-in slide-in-from-bottom-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main Collapsible Sidebar */}
      <Sidebar
        currentTab={currentTab}
        onSelectTab={(tab) => setCurrentTab(tab)}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
        mobileOpen={mobileDrawerOpen}
        onCloseMobile={() => setMobileDrawerOpen(false)}
        user={currentUser}
        onOpenAuth={(mode) => {
          setAuthMode(mode);
          setAuthModalOpen(true);
        }}
        onLogout={handleLogout}
      />

      {/* Main Dynamic Viewport */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Top Header Mobile / Tablet Bar */}
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-800 bg-[#070b14]/90 px-4 sm:px-6 backdrop-blur-md">
          <div className="flex items-center space-x-3">
            {/* Mobile Hamburger Drawer Trigger */}
            <button
              onClick={() => setMobileDrawerOpen(true)}
              className="md:hidden rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex items-center space-x-2">
              <span className="text-sm font-bold text-slate-200 capitalize">
                {currentTab === "home" ? "Workspace Overview" : currentTab === "papers" ? "Research Papers" : currentTab === "datasets" ? "Datasets Discovery" : currentTab === "library" ? "My Research Library" : currentTab === "history" ? "Search History" : "System Settings"}
              </span>
            </div>
          </div>

          {/* Quick Header Controls */}
          <div className="flex items-center space-x-3 text-xs">
            {currentUser ? (
              <div className="flex items-center space-x-2 font-mono text-slate-300 bg-slate-900/80 px-2.5 py-1 rounded-lg border border-slate-800">
                <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
                <span className="truncate max-w-[130px] sm:max-w-[200px]">{currentUser.email}</span>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => {
                    setAuthMode("login");
                    setAuthModalOpen(true);
                  }}
                  className="rounded-lg px-2.5 py-1 text-slate-300 hover:text-white transition"
                >
                  Sign In
                </button>
                <button
                  onClick={() => {
                    setAuthMode("signup");
                    setAuthModalOpen(true);
                  }}
                  className="rounded-lg bg-blue-600 px-3 py-1 font-semibold text-white shadow hover:bg-blue-500 transition"
                >
                  Join Free
                </button>
              </div>
            )}
          </div>
        </header>

        {/* Viewport Content */}
        <main className="flex-1 overflow-y-auto px-4 sm:px-8 py-6">
          {currentTab === "home" && (
            <HomeView
              onNavigate={(tab) => setCurrentTab(tab)}
              onSearchPapers={(q) => setPaperSearchQuery(q)}
              onSearchDatasets={(q) => setDatasetSearchQuery(q)}
              recentSearches={[]}
            />
          )}

          {currentTab === "papers" && (
            <PapersView
              initialQuery={paperSearchQuery}
              onSavePaper={handleSavePaper}
              savedPaperIds={savedPaperIds}
              onNavigateToDatasetSearch={(dsQ) => {
                setDatasetSearchQuery(dsQ);
                setCurrentTab("datasets");
              }}
            />
          )}

          {currentTab === "datasets" && (
            <DatasetsView
              initialQuery={datasetSearchQuery}
              onSaveDataset={handleSaveDataset}
              savedDatasetIds={savedDatasetIds}
              onNavigateToPaperSearch={(pQ) => {
                setPaperSearchQuery(pQ);
                setCurrentTab("papers");
              }}
            />
          )}

          {currentTab === "library" && (
            <LibraryView
              user={currentUser}
              onOpenAuth={(mode) => {
                setAuthMode(mode);
                setAuthModalOpen(true);
              }}
              onOpenPaperInApp={(p) => setActiveReaderPaper(p)}
              onOpenPaperSummary={(p) => setActiveSummaryPaper(p)}
              onOpenDatasetDetails={(d) => setActiveDatasetDetail(d)}
            />
          )}

          {currentTab === "history" && (
            <HistoryView
              user={currentUser}
              onOpenAuth={(mode) => {
                setAuthMode(mode);
                setAuthModalOpen(true);
              }}
              onReopenPaperSearch={(q) => setPaperSearchQuery(q)}
              onReopenDatasetSearch={(q) => setDatasetSearchQuery(q)}
              onNavigate={(tab) => setCurrentTab(tab)}
            />
          )}

          {currentTab === "settings" && (
            <SettingsView
              user={currentUser}
              onOpenAuth={(mode) => {
                setAuthMode(mode);
                setAuthModalOpen(true);
              }}
            />
          )}
        </main>
      </div>

      {/* Global Modals */}
      <AuthModal
        isOpen={authModalOpen}
        initialMode={authMode}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={(u) => {
          setCurrentUser(u);
          loadUserSavedItems();
          showToast(`Welcome back, ${u.email}!`);
        }}
      />

      <InAppReaderModal
        paper={activeReaderPaper}
        onClose={() => setActiveReaderPaper(null)}
        onShowSummary={(p) => {
          setActiveReaderPaper(null);
          setActiveSummaryPaper(p);
        }}
        onSavePaper={handleSavePaper}
        isSaved={activeReaderPaper ? savedPaperIds.has(activeReaderPaper.id) : false}
      />

      <SummaryModal
        paper={activeSummaryPaper}
        onClose={() => setActiveSummaryPaper(null)}
        onOpenInApp={(p) => {
          setActiveSummaryPaper(null);
          setActiveReaderPaper(p);
        }}
      />

      <DatasetDetailModal
        dataset={activeDatasetDetail}
        onClose={() => setActiveDatasetDetail(null)}
        onSaveDataset={handleSaveDataset}
        isSaved={activeDatasetDetail ? savedDatasetIds.has(activeDatasetDetail.id) : false}
      />
    </div>
  );
}
