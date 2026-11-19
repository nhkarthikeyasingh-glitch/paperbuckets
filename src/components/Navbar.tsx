"use client";

import React, { useState } from "react";
import { BookOpen, Search, User, Bookmark, History, LogOut, Sparkles, CheckCircle2 } from "lucide-react";

interface NavbarProps {
  user: { id: string; email: string } | null;
  onOpenAuth: (mode: "login" | "signup") => void;
  onOpenSaved: () => void;
  onLogout: () => void;
  onQuickSearch: (query: string) => void;
}

export default function Navbar({
  user,
  onOpenAuth,
  onOpenSaved,
  onLogout,
  onQuickSearch,
}: NavbarProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-800 bg-[#090d16]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <div
          onClick={() => onQuickSearch("")}
          className="flex cursor-pointer items-center space-x-3 transition-opacity hover:opacity-90"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-cyan-400 shadow-lg shadow-blue-500/20">
            <BookOpen className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xl font-bold tracking-tight text-white">
                Paper<span className="text-blue-400">Buckets</span>
              </span>
              <span className="rounded-full bg-blue-500/10 px-2 py-0.5 text-[10px] font-semibold text-blue-400 border border-blue-500/20">
                DEEP RESEARCH
              </span>
            </div>
            <p className="text-[11px] text-slate-400 hidden sm:block">
              Multi-source paper discovery & approach segregation
            </p>
          </div>
        </div>

        {/* Right Action Controls */}
        <div className="flex items-center space-x-3">
          <div className="hidden lg:flex items-center space-x-2 text-xs text-slate-400 border-r border-slate-800 pr-4">
            <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>Free & Open Access for Everyone</span>
          </div>

          {user ? (
            <div className="relative">
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center space-x-2 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700 hover:text-white"
              >
                <div className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-[10px] text-white uppercase font-bold">
                  {user.email.charAt(0)}
                </div>
                <span className="max-w-[140px] truncate sm:inline-block">{user.email}</span>
              </button>

              {dropdownOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setDropdownOpen(false)} />
                  <div className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-800 bg-[#0f172a] p-1.5 shadow-2xl z-50">
                    <div className="px-3 py-2 border-b border-slate-800/80 mb-1">
                      <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Signed In As</p>
                      <p className="text-xs text-slate-200 truncate font-mono mt-0.5">{user.email}</p>
                    </div>

                    <button
                      onClick={() => {
                        setDropdownOpen(false);
                        onOpenSaved();
                      }}
                      className="flex w-full items-center space-x-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition text-left"
                    >
                      <Bookmark className="h-4 w-4 text-blue-400" />
                      <span>My Saved Buckets</span>
                    </button>

                    <button
                      onClick={() => {
                        setDropdownOpen(false);
                        onLogout();
                      }}
                      className="flex w-full items-center space-x-2.5 rounded-lg px-3 py-2 text-xs font-medium text-rose-400 hover:bg-rose-500/10 transition text-left mt-1"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="flex items-center space-x-2">
              <button
                onClick={() => onOpenAuth("login")}
                className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/80 transition"
              >
                Sign In
              </button>
              <button
                onClick={() => onOpenAuth("signup")}
                className="flex items-center space-x-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-md shadow-blue-600/30 hover:bg-blue-500 transition"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Join Free</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
