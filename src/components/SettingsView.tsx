"use client";

import React from "react";
import {
  Settings,
  ShieldCheck,
  Key,
  Server,
  Database,
  Mail,
  Sparkles,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Info,
} from "lucide-react";

interface SettingsViewProps {
  user: { id: string; email: string } | null;
  onOpenAuth: (mode: "login" | "signup") => void;
}

export default function SettingsView({ user, onOpenAuth }: SettingsViewProps) {
  const integrations = [
    {
      name: "OpenAlex Works API",
      type: "Academic Literature",
      status: "Active (Free Public)",
      notes: "Queries 250M+ scientific records with abstract reconstruction",
      color: "text-emerald-400",
    },
    {
      name: "arXiv Export API",
      type: "Preprint Server",
      status: "Active (Free Public)",
      notes: "Fetches physics, CS, AI, and math preprints + open-access PDFs",
      color: "text-emerald-400",
    },
    {
      name: "Semantic Scholar Graph",
      type: "Citation Intelligence",
      status: "Active (Free Public)",
      notes: "Retrieves study fields, paper citations, and external IDs",
      color: "text-emerald-400",
    },
    {
      name: "Crossref Metadata API",
      type: "Publisher DOIs",
      status: "Active (Free Public)",
      notes: "Verifies official DOIs, journals, and publication dates",
      color: "text-emerald-400",
    },
    {
      name: "Hugging Face Datasets",
      type: "Machine Learning Data",
      status: "Active (Free Public)",
      notes: "Searches AI, NLP, and Computer Vision benchmark datasets",
      color: "text-emerald-400",
    },
    {
      name: "OpenML Repository",
      type: "ML Benchmarks",
      status: "Active (Free Public)",
      notes: "Retrieves verified tabular datasets and evaluation matrices",
      color: "text-emerald-400",
    },
    {
      name: "Zenodo Scientific Records",
      type: "Scientific Archives",
      status: "Active (Free Public)",
      notes: "Open data archives curated by CERN / EU OpenAIRE",
      color: "text-emerald-400",
    },
    {
      name: "Google Scholar Linker",
      type: "External Academic Discovery",
      status: "Active (Direct Link)",
      notes: "Generates topic-specific Google Scholar search link in new tab",
      color: "text-blue-400",
    },
    {
      name: "Resend / SMTP Delivery",
      type: "Email & Real OTP",
      status: "Configurable via .env",
      notes: "Dispatches 6-digit verification codes to actual email inboxes",
      color: "text-cyan-400",
    },
    {
      name: "Google Gemini 1.5 Flash",
      type: "AI Synthesis",
      status: "Optional (Free Fallback Active)",
      notes: "Enhances 14-section summaries; built-in zero-cost NLP fallback active",
      color: "text-purple-400",
    },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-8 py-6">
      {/* Title */}
      <div className="border-b border-slate-800 pb-4">
        <h1 className="text-2xl font-bold text-white">System Settings &amp; API Status</h1>
        <p className="text-xs text-slate-400 mt-1">
          Inspect integrated research providers, database modes, and authentication status.
        </p>
      </div>

      {/* Account Card */}
      <div className="rounded-2xl border border-slate-800 bg-[#0c1222] p-6 space-y-4">
        <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-blue-400">
          <ShieldCheck className="h-4 w-4" />
          <span>Account &amp; Session Management</span>
        </div>

        {user ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl bg-slate-900/80 p-4 border border-slate-800">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 block">Signed-In Account</span>
              <span className="text-sm font-semibold text-white font-mono">{user.email}</span>
              <span className="text-[11px] text-slate-400 block mt-0.5">User ID: {user.id}</span>
            </div>
            <span className="inline-flex items-center space-x-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-400 border border-emerald-500/20">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Active Session</span>
            </span>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl bg-slate-900/60 p-4 border border-slate-800">
            <div>
              <p className="text-xs text-slate-300">You are currently browsing as a guest.</p>
              <p className="text-[11px] text-slate-500 mt-0.5">Sign in to save papers and retain search history.</p>
            </div>
            <button
              onClick={() => onOpenAuth("login")}
              className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 transition"
            >
              Sign In / Register
            </button>
          </div>
        )}
      </div>

      {/* Integration Status Table */}
      <div className="rounded-2xl border border-slate-800 bg-[#0c1222] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
            <Server className="h-4 w-4" />
            <span>Research Provider &amp; API Statuses</span>
          </div>
          <span className="text-xs text-slate-500">10 Provider Modules</span>
        </div>

        <div className="divide-y divide-slate-800/80 rounded-xl border border-slate-800 bg-slate-900/60 overflow-hidden text-xs">
          {integrations.map((item) => (
            <div key={item.name} className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 gap-2">
              <div className="space-y-0.5">
                <div className="flex items-center space-x-2">
                  <span className="font-bold text-slate-200">{item.name}</span>
                  <span className="text-[10px] text-slate-500 font-mono">({item.type})</span>
                </div>
                <p className="text-[11px] text-slate-400">{item.notes}</p>
              </div>

              <span className={`font-mono text-[11px] font-semibold shrink-0 ${item.color}`}>
                {item.status}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Database & Deployment Architecture */}
      <div className="rounded-2xl border border-slate-800 bg-[#0c1222] p-6 space-y-3">
        <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-purple-400">
          <Database className="h-4 w-4" />
          <span>Storage &amp; Deployment Architecture</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-slate-300">
          <div className="rounded-xl bg-slate-900/70 p-4 border border-slate-800 space-y-1">
            <span className="font-bold text-white block">PostgreSQL / Neon / Supabase</span>
            <p className="text-slate-400">
              Prisma schema configured with full relational models for Users, VerificationOTPs, Papers, Buckets, Datasets, and Summaries.
            </p>
          </div>
          <div className="rounded-xl bg-slate-900/70 p-4 border border-slate-800 space-y-1">
            <span className="font-bold text-white block">High-Performance Local Cache</span>
            <p className="text-slate-400">
              Equipped with Node.js built-in WAL-mode SQLite database to guarantee sub-millisecond caching and 0-configuration local runs.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
