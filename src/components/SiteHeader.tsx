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
  { href: "/settings", label: "API Status" },
];

export function BrandMark({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="28" height="28" fill="#0A0A0A" />
      <rect x="5" y="6" width="18" height="3" fill="#FFFFFF" />
      <rect x="5" y="12.5" width="11" height="3" fill="#E4002B" />
      <rect x="18" y="12.5" width="5" height="3" fill="#FFFFFF" />
      <rect x="5" y="19" width="7" height="3" fill="#FFFFFF" />
      <rect x="14" y="19" width="9" height="3" fill="#FFFFFF" />
    </svg>
  );
}

export default function SiteHeader() {
  const pathname = usePathname();
  const { user, openAuth, logout, comparePapers, openCompareDrawer } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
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
        className={`sticky top-0 z-40 w-full border-b bg-white transition-colors duration-150 ${
          scrolled ? "border-ink" : "border-rule"
        }`}
      >
        <div className="mx-auto flex h-16 max-w-editorial items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          {/* Pure Swiss brand lockup */}
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2.5 text-ink transition-opacity hover:opacity-80"
          >
            <BrandMark className="h-6 w-6" />
            <span className="whitespace-nowrap text-[17px] font-bold tracking-[-0.03em]">
              PaperBuckets
            </span>
          </Link>

          {/* Desktop nav (>=1024px) */}
          <nav className="hidden items-center gap-7 lg:flex" aria-label="Main navigation">
            {NAV_LINKS.map((link) => {
              const active =
                pathname === link.href ||
                (link.href !== "/" && pathname?.startsWith(link.href));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`relative whitespace-nowrap py-1 text-[13.5px] font-medium transition-colors ${
                    active ? "text-ink" : "text-ink-muted hover:text-ink"
                  }`}
                >
                  {link.label}
                  {active && (
                    <motion.span
                      layoutId="pb-nav-underline"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      className="absolute inset-x-0 -bottom-[21px] h-[2px] bg-vermilion"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Desktop actions */}
          <div className="hidden shrink-0 items-center gap-3 lg:flex">
            {comparePapers.length > 0 && (
              <button
                onClick={openCompareDrawer}
                className="inline-flex whitespace-nowrap items-center gap-1.5 border border-ink px-2.5 py-1.5 font-mono text-[11px] font-medium text-ink transition hover:bg-ink hover:text-white"
              >
                <Scale className="h-3.5 w-3.5 text-vermilion" />
                Compare ({comparePapers.length})
              </button>
            )}

            {user ? (
              <div className="flex items-center gap-3">
                <Link
                  href="/library"
                  className="max-w-[165px] truncate border border-rule bg-ledger px-2.5 py-1.5 font-mono text-[11px] text-ink transition hover:border-ink"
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
              <div className="flex items-center gap-4">
                <button
                  onClick={() => openAuth("login")}
                  className="whitespace-nowrap text-[13.5px] font-medium text-ink-muted transition hover:text-ink"
                >
                  Sign in
                </button>
                <button
                  onClick={() => openAuth("signup")}
                  className="btn-wipe inline-flex whitespace-nowrap items-center gap-1 border border-ink bg-ink px-4 py-2 text-[12.5px] font-semibold text-white transition"
                >
                  Sign up
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Mobile/tablet menu button */}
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

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#0a0a0a]/60 backdrop-blur-[1px] lg:hidden"
            onClick={() => setMobileOpen(false)}
          >
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="ml-auto flex h-full w-[82%] max-w-xs flex-col justify-between border-l border-ink bg-white p-6"
            >
              <div>
                <div className="mb-8 flex items-center justify-between border-b border-rule pb-4">
                  <span className="flex items-center gap-2 text-lg font-bold tracking-tight">
                    <BrandMark className="h-5 w-5" /> PaperBuckets
                  </span>
                  <button
                    onClick={() => setMobileOpen(false)}
                    className="border border-rule p-1.5 text-ink"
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
                        transition={{ delay: 0.035 * idx, duration: 0.24 }}
                      >
                        <Link
                          href={link.href}
                          className={`flex items-center justify-between py-3.5 text-xl font-semibold tracking-tight ${
                            active ? "text-vermilion" : "text-ink"
                          }`}
                        >
                          <span>{link.label}</span>
                          {active && <span className="h-2 w-2 bg-vermilion" aria-hidden="true" />}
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
                      className="border border-ink py-2.5 text-xs font-semibold text-ink"
                    >
                      Sign in
                    </button>
                    <button
                      onClick={() => {
                        setMobileOpen(false);
                        openAuth("signup");
                      }}
                      className="bg-ink py-2.5 text-xs font-semibold text-white"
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
