"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, Scale, ArrowUpRight, LogOut } from "lucide-react";
import { useApp } from "./AppProvider";

const NAV_LINKS = [
  { href: "/research", label: "Research" },
  { href: "/datasets", label: "Datasets" },
  { href: "/library", label: "Library" },
  { href: "/about", label: "About" },
  { href: "/settings", label: "Status" },
];

export function BrandMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect x="2" y="2" width="32" height="32" stroke="currentColor" strokeWidth="1.5" />
      <rect x="7" y="9" width="22" height="3.5" fill="currentColor" />
      <rect x="7" y="16" width="13" height="3.5" fill="#C44323" />
      <rect x="22.5" y="16" width="6.5" height="3.5" fill="currentColor" />
      <rect x="7" y="23" width="9" height="3.5" fill="currentColor" />
      <rect x="18.5" y="23" width="10.5" height="3.5" fill="#1B5E52" />
    </svg>
  );
}

export default function SiteHeader() {
  const pathname = usePathname();
  const { user, openAuth, logout, comparePapers, openCompareDrawer } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  return (
    <>
      <header
        className={`sticky top-0 z-40 w-full border-b bg-[#f6f3ec] transition-colors duration-200 ${
          scrolled ? "border-[#141615]/25 shadow-[0_1px_0_rgba(20,22,21,0.06)]" : "border-rule"
        }`}
      >
        <div className="mx-auto flex h-16 max-w-editorial items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          {/* Brand */}
          <Link
            href="/"
            className="group flex shrink-0 items-center gap-3 text-ink transition-opacity hover:opacity-85"
          >
            <BrandMark className="h-7 w-7 transition-transform duration-300 group-hover:rotate-3" />
            <div className="flex flex-col leading-none">
              <span className="whitespace-nowrap font-display text-[22px] tracking-tight">
                Paper<span className="italic text-vermilion">Buckets</span>
              </span>
              <span className="meta-label mt-0.5 hidden whitespace-nowrap text-[9px] text-ink-muted sm:block">
                Index &amp; Approach Folio
              </span>
            </div>
          </Link>

          {/* Desktop Nav (>=1024px so tablet never cramps) */}
          <nav className="hidden items-center gap-7 lg:flex" aria-label="Main navigation">
            {NAV_LINKS.map((link) => {
              const active =
                pathname === link.href ||
                (link.href !== "/" && pathname?.startsWith(link.href));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`relative whitespace-nowrap py-1 text-[13px] font-medium tracking-wide transition-colors ${
                    active ? "text-ink" : "text-ink-muted hover:text-ink"
                  }`}
                >
                  {link.label}
                  {active && (
                    <motion.span
                      layoutId="pb-nav-underline"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className="absolute inset-x-0 -bottom-[21px] h-[2px] bg-vermilion"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Desktop Actions */}
          <div className="hidden shrink-0 items-center gap-3 lg:flex">
            {comparePapers.length > 0 && (
              <button
                onClick={openCompareDrawer}
                className="inline-flex whitespace-nowrap items-center gap-1.5 border border-ink px-2.5 py-1.5 font-mono text-[11px] font-medium text-ink transition hover:bg-ink hover:text-paper"
              >
                <Scale className="h-3.5 w-3.5 text-vermilion" />
                Compare ({comparePapers.length})
              </button>
            )}

            {user ? (
              <div className="flex items-center gap-3">
                <Link
                  href="/library"
                  className="max-w-[160px] truncate border border-rule bg-plate px-2.5 py-1.5 font-mono text-[11px] text-ink transition hover:border-ink"
                >
                  {user.email}
                </Link>
                <button
                  onClick={logout}
                  className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted transition hover:text-vermilion"
                  aria-label="Sign out"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <button
                  onClick={() => openAuth("login")}
                  className="whitespace-nowrap text-[13px] font-medium text-ink-muted transition hover:text-ink"
                >
                  Sign In
                </button>
                <button
                  onClick={() => openAuth("signup")}
                  className="btn-wipe inline-flex whitespace-nowrap items-center gap-1 border border-ink bg-ink px-4 py-1.5 text-[12px] font-medium tracking-wide text-paper transition"
                >
                  Create Account
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Mobile & Tablet Drawer Trigger */}
          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex items-center justify-center border border-rule p-2 text-ink lg:hidden"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {/* Mobile & Tablet Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#111312]/65 backdrop-blur-[2px] lg:hidden"
            onClick={() => setMobileOpen(false)}
          >
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="ml-auto flex h-full w-[82%] max-w-xs flex-col justify-between border-l border-ink bg-paper p-6"
            >
              <div>
                <div className="mb-8 flex items-center justify-between border-b border-rule pb-4">
                  <span className="font-display text-2xl">
                    Paper<span className="italic text-vermilion">Buckets</span>
                  </span>
                  <button
                    onClick={() => setMobileOpen(false)}
                    className="border border-rule p-1.5 text-ink"
                    aria-label="Close navigation drawer"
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
                        initial={{ opacity: 0, x: 16 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.04 * idx, duration: 0.28 }}
                      >
                        <Link
                          href={link.href}
                          className={`flex items-baseline justify-between py-3.5 font-display text-2xl ${
                            active ? "italic text-vermilion" : "text-ink"
                          }`}
                        >
                          <span>{link.label}</span>
                          <span className="meta-label text-[10px] text-ink-muted">
                            0{idx + 1}
                          </span>
                        </Link>
                      </motion.div>
                    );
                  })}
                </nav>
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
                      className="w-full border border-ink px-4 py-2.5 text-xs font-semibold text-ink transition hover:bg-vermilion hover:text-white hover:border-vermilion"
                    >
                      Sign Out
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      onClick={() => {
                        setMobileOpen(false);
                        openAuth("login");
                      }}
                      className="border border-ink py-2.5 text-xs font-semibold text-ink"
                    >
                      Sign In
                    </button>
                    <button
                      onClick={() => {
                        setMobileOpen(false);
                        openAuth("signup");
                      }}
                      className="bg-ink py-2.5 text-xs font-semibold text-paper"
                    >
                      Join Free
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
