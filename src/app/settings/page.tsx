"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Clock, ExternalLink, Download } from "lucide-react";
import { useApp } from "@/components/AppProvider";

interface HealthPayload {
  ok: boolean;
  timestamp: string;
  providers: { name: string; kind: string; auth: string; status: string }[];
  envStatus: Record<string, string | boolean>;
}

export default function SettingsPage() {
  const { user, openAuth, logout, toast } = useApp();
  const [health, setHealth] = useState<HealthPayload | null>(null);

  useEffect(() => {
    fetch("/api/health")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setHealth(d))
      .catch(() => {});
  }, []);

  const exportLibraryJson = async () => {
    if (!user) {
      openAuth("login");
      return;
    }
    const [p, d, c, n] = await Promise.all([
      fetch("/api/user/saved").then((r) => r.json()),
      fetch("/api/user/saved-datasets").then((r) => r.json()),
      fetch("/api/user/collections").then((r) => r.json()),
      fetch("/api/user/notes").then((r) => r.json()),
    ]);
    const payload = {
      exportedAt: new Date().toISOString(),
      email: user.email,
      savedPapers: p.papers || [],
      savedDatasets: d.datasets || [],
      collections: c.collections || [],
      notes: n.notes || [],
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "paperbuckets-workspace-export.json";
    a.click();
    URL.revokeObjectURL(a.href);
    toast("Workspace exported as JSON.");
  };

  return (
    <div className="bg-paper text-ink">
      <section className="border-b border-ink bg-[#F7F7F8]">
        <div className="mx-auto max-w-editorial px-4 py-10 sm:px-6 lg:px-10">
          <span className="meta-label text-cobalt">System Diagnostics</span>
          <h1 className="display-chapter mt-2">Provider Status &amp; Settings</h1>
        </div>
      </section>

      <div className="mx-auto max-w-editorial space-y-10 px-4 py-10 sm:px-6 lg:px-10">
        {/* Account */}
        <section className="border border-ink bg-plate p-6">
          <h2 className="meta-label mb-4 text-ink-muted">Account &amp; Workspace Data</h2>
          {user ? (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-mono text-sm font-semibold text-ink">{user.email}</p>
                <p className="mt-0.5 text-xs text-ink-muted">Authenticated session active.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={exportLibraryJson}
                  className="inline-flex items-center gap-1.5 border border-ink bg-paper px-4 py-2 text-xs font-medium text-ink hover:bg-ink hover:text-paper"
                >
                  <Download className="h-3.5 w-3.5" /> Export Workspace JSON
                </button>
                <button
                  type="button"
                  onClick={logout}
                  className="border border-vermilion px-4 py-2 text-xs font-medium text-vermilion hover:bg-vermilion hover:text-[var(--accent-contrast)]"
                >
                  Sign Out
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm text-ink-muted">
                Browsing as guest. Sign in to manage saved papers, datasets, collections, and notes.
              </p>
              <button
                type="button"
                onClick={() => openAuth("login")}
                className="btn-wipe border border-ink bg-ink px-5 py-2 text-xs font-semibold uppercase tracking-wider text-paper transition"
              >
                Sign In
              </button>
            </div>
          )}
        </section>

        {/* Runtime Environment */}
        {health && (
          <section className="border border-rule bg-plate p-6">
            <h2 className="meta-label mb-4 text-ink-muted">Server Configuration Summary</h2>
            <dl className="divide-y divide-rule text-xs">
              <div className="flex flex-wrap justify-between gap-2 py-3">
                <dt className="text-ink-muted">AI Summarization / Clustering</dt>
                <dd className="font-mono text-ink">{String(health.envStatus.aiProvider)}</dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2 py-3">
                <dt className="text-ink-muted">Optional Web Discovery</dt>
                <dd className="font-mono text-ink">{String(health.envStatus.webDiscovery)}</dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2 py-3">
                <dt className="text-ink-muted">Email OTP Delivery</dt>
                <dd className="font-mono text-ink">{String(health.envStatus.emailOtp)}</dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2 py-3">
                <dt className="text-ink-muted">Database Layer</dt>
                <dd className="font-mono text-ink">{String(health.envStatus.database)}</dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2 py-3">
                <dt className="text-ink-muted">Google Search Console Token</dt>
                <dd className="font-mono text-ink">
                  {health.envStatus.googleVerification ? "Real token set" : "Not configured yet"}
                </dd>
              </div>
            </dl>
          </section>
        )}

        {/* Providers Table */}
        {health && (
          <section className="border border-rule bg-plate">
            <div className="border-b border-rule px-6 py-4">
              <h2 className="meta-label text-ink-muted">Integrated Discovery Sources</h2>
            </div>
            <div className="divide-y divide-rule text-xs">
              {health.providers.map((p) => (
                <div key={p.name} className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5">
                  <div>
                    <p className="font-medium text-ink">{p.name}</p>
                    <p className="font-mono text-[10px] text-ink-muted">
                      {p.kind.toUpperCase()} · {p.auth}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 border px-2.5 py-0.5 font-mono text-[10px] ${
                      p.status === "active"
                        ? "border-teal/40 bg-teal-soft text-teal"
                        : "border-rule bg-ledger text-ink-muted"
                    }`}
                  >
                    {p.status === "active" ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : p.status === "external" ? (
                      <ExternalLink className="h-3 w-3" />
                    ) : (
                      <Clock className="h-3 w-3" />
                    )}
                    {p.status}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
