"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, Scale, ArrowUpRight, LogOut, Sun, Moon, Sparkles } from "lucide-react";
import { useApp } from "./AppProvider";
import LiquidWaveButton from "./LiquidWaveButton";

const NAV_LINKS = [
  { href: "/research", label: "Research" },
  { href: "/datasets", label: "Datasets" },
  { href: "/library", label: "Library" },
  { href: "/about", label: "About" },
  { href: "/settings", label: "API Status" },
];

export function BrandMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="1"
        y="1"
        width="26"
        height="26"
        rx="7"
        fill="var(--obsidian)"
        stroke="var(--accent)"
        strokeWidth="1.4"
        strokeOpacity="0.8"
      />
      <rect x="6" y="7" width="16" height="3" rx="1.5" fill="var(--accent)" />
      <rect x="6" y="12.5" width="9.5" height="3" rx="1.5" fill="var(--mint)" />
      <rect x="17.5" y="12.5" width="4.5" height="3" rx="1.5" fill="#f4f5f8" />
      <rect x="6" y="18" width="6.5" height="3" rx="1.5" fill="#f4f5f8" />
      <rect x="14.5" y="18" width="7.5" height="3" rx="1.5" fill="var(--accent)" />
    </svg>
  );
}

export default function SiteHeader() {
  const pathname = usePathname();
  const { user, theme, toggleTheme, replayIntro, openAuth, logout, comparePapers, openCompareDrawer } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  return (
    <>
      <header className="sticky top-0 z-40 w-full px-3 pt-3 sm:px-6">
        <div className="pb-nav-pill mx-auto flex h-14 max-w-[1240px] items-center justify-between gap-3 rounded-full px-3.5 sm:px-5">
          {/* Brand lockup */}
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2.5 text-ink transition-opacity hover:opacity-85"
          >
            <BrandMark className="h-7 w-7" />
            <span className="whitespace-nowrap font-display text-[16.5px] font-bold tracking-[-0.03em]">
              PaperBuckets
            </span>
          </Link>

          {/* Desktop floating glass nav */}
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
            {NAV_LINKS.map((link) => {
              const active =
                pathname === link.href ||
                (link.href !== "/" && pathname?.startsWith(link.href));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`relative whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors ${
                    active ? "text-ink" : "text-ink-muted hover:text-ink"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="pb-nav-pill-active"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 z-0 rounded-full border border-rule-strong bg-vermilion-soft"
                    />
                  )}
                  <span className="relative z-10">{link.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Desktop right controls */}
          <div className="hidden shrink-0 items-center gap-2 lg:flex">
            {comparePapers.length > 0 && (
              <button
                onClick={openCompareDrawer}
                className="inline-flex whitespace-nowrap items-center gap-1.5 rounded-full border border-rule-strong bg-vermilion-soft px-3 py-1.5 font-mono text-[11px] font-medium text-ink transition hover:scale-105"
              >
                <Scale className="h-3.5 w-3.5 text-vermilion" />
                {comparePapers.length}
              </button>
            )}

            <button
              type="button"
              onClick={replayIntro}
              title="Replay atom merge intro"
              aria-label="Replay atom merge intro"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-rule text-ink-muted transition hover:border-vermilion hover:text-vermilion active:scale-90"
            >
              <Sparkles className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              title={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-rule px-2.5 text-[11px] font-mono text-ink-muted transition hover:border-rule-strong hover:text-ink active:scale-95"
            >
              {theme === "dark" ? (
                <Sun className="h-3.5 w-3.5 text-[#f2c27b]" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-vermilion" />
              )}
              <span className="hidden xl:inline">{theme === "dark" ? "Light" : "Dark"}</span>
            </button>

            {user ? (
              <div className="flex items-center gap-2">
                <Link
                  href="/library"
                  className="max-w-[140px] truncate rounded-full border border-rule bg-ledger px-3 py-1.5 font-mono text-[11px] text-ink transition hover:border-rule-strong"
                >
                  {user.email}
                </Link>
                <button
                  onClick={logout}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-rule text-ink-muted transition hover:border-vermilion hover:text-vermilion"
                  aria-label="Sign out"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => openAuth("login")}
                  className="whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] font-medium text-ink-muted transition hover:text-ink"
                >
                  Sign in
                </button>
                <LiquidWaveButton variant="primary" showBrackets={false} onClick={() => openAuth("signup")} className="rounded-full px-4 py-1.5 text-[12.5px]">
                  Sign up
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </LiquidWaveButton>
              </div>
            )}
          </div>

          {/* Mobile/tablet controls */}
          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-rule text-ink transition hover:border-rule-strong"
            >
              {theme === "dark" ? <Sun className="h-4 w-4 text-[#f2c27b]" /> : <Moon className="h-4 w-4 text-vermilion" />}
            </button>
            <button
              onClick={() => setMobileOpen((v) => !v)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-rule text-ink"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm lg:hidden"
            onClick={() => setMobileOpen(false)}
          >
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="pb-glass-panel ml-auto flex h-full w-[82%] max-w-xs flex-col justify-between rounded-l-2xl p-6"
            >
              <div>
                <div className="mb-6 flex items-center justify-between border-b border-rule pb-4">
                  <span className="flex items-center gap-2 font-display text-lg font-bold tracking-tight text-ink">
                    <BrandMark className="h-6 w-6" /> PaperBuckets
                  </span>
                  <button
                    onClick={() => setMobileOpen(false)}
                    className="rounded-full border border-rule p-1.5 text-ink"
                    aria-label="Close navigation menu"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <nav className="flex flex-col divide-y divide-rule">
                  {[{ href: "/", label: "Home" }, ...NAV_LINKS].map((link, idx) => {
                    const active = pathname === link.href;
                    return (
                      <motion.div
                        key={link.href}
                        initial={{ opacity: 0, x: 14 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.03 * idx, duration: 0.22 }}
                      >
                        <Link
                          href={link.href}
                          className={`flex items-center justify-between py-3.5 font-display text-lg font-semibold tracking-tight ${
                            active ? "text-vermilion" : "text-ink"
                          }`}
                        >
                          <span>{link.label}</span>
                          {active && <span className="h-2 w-2 rounded-full bg-vermilion" aria-hidden="true" />}
                        </Link>
                      </motion.div>
                    );
                  })}
                </nav>

                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    replayIntro();
                  }}
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full border border-rule py-2.5 font-mono text-xs text-ink hover:border-vermilion hover:text-vermilion"
                >
                  <Sparkles className="h-3.5 w-3.5" /> Replay atom intro
                </button>
              </div>

              <div className="border-t border-rule pt-5">
                {user ? (
                  <div className="space-y-3">
                    <p className="truncate font-mono text-xs text-ink-muted">{user.email}</p>
                    <button
                      onClick={() => {
                        setMobileOpen(false);
                        logout();
                      }}
                      className="w-full rounded-full border border-rule-strong px-4 py-2.5 text-xs font-semibold text-ink transition hover:bg-vermilion hover:text-[var(--accent-contrast)]"
                    >
                      Sign out
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      onClick={() => {
                        setMobileOpen(false);
                        openAuth("login");
                      }}
                      className="rounded-full border border-rule-strong py-2.5 text-xs font-semibold text-ink"
                    >
                      Sign in
                    </button>
                    <button
                      onClick={() => {
                        setMobileOpen(false);
                        openAuth("signup");
                      }}
                      className="rounded-full bg-vermilion py-2.5 text-xs font-semibold text-[var(--accent-contrast)]"
                    >
                      Sign up
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
