"use client";

import React, { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, Mail, KeyRound, Lock, ArrowRight, AlertCircle, CheckCircle2 } from "lucide-react";

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: "login" | "signup";
  onClose: () => void;
  onSuccess: (user: { id: string; email: string }) => void;
}

export default function AuthModal({
  isOpen,
  initialMode = "signup",
  onClose,
  onSuccess,
}: AuthModalProps) {
  const [mode, setMode] = useState<"login" | "signup" | "forgot">(initialMode);
  const [step, setStep] = useState<"email" | "verify">("email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [localDevOtp, setLocalDevOtp] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setStep("email");
      setErrorMsg(null);
      setInfoMsg(null);
      setLocalDevOtp(null);
    }
  }, [isOpen, initialMode]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Sign-in failed.");
      onSuccess(data.user);
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setInfoMsg(null);
    setLocalDevOtp(null);
    try {
      const res = await fetch("/api/auth/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.cooldownSeconds) setCooldown(data.cooldownSeconds);
        throw new Error(data.error || "Could not send verification code.");
      }
      setInfoMsg(data.message);
      setCooldown(60);
      if (data.devOtp) {
        setLocalDevOtp(data.devOtp);
      }
      setStep("verify");
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Verification failed.");
      onSuccess(data.user);
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      const res = await fetch("/api/auth/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "request", email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed.");
      setInfoMsg(data.message);
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0A0A]/70 p-4 backdrop-blur-[2px]"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="PaperBuckets Authentication"
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 20, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md border border-ink bg-paper text-ink shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-rule px-6 py-4">
              <span className="meta-label text-vermilion">
                {mode === "signup"
                  ? "New Researcher Account"
                  : mode === "login"
                    ? "Member Sign In"
                    : "Password Recovery"}
              </span>
              <button
                onClick={onClose}
                className="border border-rule p-1 text-ink-muted hover:border-ink hover:text-ink"
                aria-label="Close authentication modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 sm:p-7">
              <h2 className="font-display text-3xl leading-tight">
                {mode === "signup"
                  ? "Save collections, notes & history."
                  : mode === "login"
                    ? "Welcome back to the folio."
                    : "Reset your password."}
              </h2>
              <p className="mt-1.5 text-xs text-ink-muted">
                Browsing and searching papers is free without an account.
              </p>

              {/* Switcher */}
              {mode !== "forgot" && (
                <div className="mt-5 grid grid-cols-2 border border-rule bg-ledger p-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setMode("signup");
                      setErrorMsg(null);
                      setInfoMsg(null);
                    }}
                    className={`py-2 font-mono text-[11px] uppercase tracking-wider transition ${
                      mode === "signup" ? "bg-ink text-paper" : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    Create Account
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode("login");
                      setErrorMsg(null);
                      setInfoMsg(null);
                    }}
                    className={`py-2 font-mono text-[11px] uppercase tracking-wider transition ${
                      mode === "login" ? "bg-ink text-paper" : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    Sign In
                  </button>
                </div>
              )}

              {errorMsg && (
                <div className="mt-4 flex items-start gap-2 border border-vermilion bg-vermilion-soft px-3 py-2.5 text-xs text-[#7c230e]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {infoMsg && (
                <div className="mt-4 flex items-start gap-2 border border-teal bg-teal-soft px-3 py-2.5 text-xs text-[#113d35]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{infoMsg}</span>
                </div>
              )}

              {localDevOtp && (
                <div className="mt-3 border border-dashed border-ink bg-plate px-3 py-2 text-xs">
                  <span className="meta-label text-[10px] text-ink-muted block">
                    Local Dev Only (hidden in production)
                  </span>
                  <span className="font-mono text-sm font-semibold tracking-widest text-ink">
                    {localDevOtp}
                  </span>
                </div>
              )}

              {/* Forms */}
              {mode === "login" && (
                <form onSubmit={handleLogin} className="mt-5 space-y-4">
                  <label className="block">
                    <span className="meta-label mb-1.5 block text-ink-muted">Email</span>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-ink-muted" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@university.edu"
                        className="w-full border border-rule bg-plate py-2.5 pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted/60 focus:border-ink focus:outline-none"
                      />
                    </div>
                  </label>

                  <label className="block">
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="meta-label text-ink-muted">Password</span>
                      <button
                        type="button"
                        onClick={() => {
                          setMode("forgot");
                          setErrorMsg(null);
                          setInfoMsg(null);
                        }}
                        className="text-[11px] font-medium text-vermilion hover:underline"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-ink-muted" />
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full border border-rule bg-plate py-2.5 pl-9 pr-3 text-sm text-ink focus:border-ink focus:outline-none"
                      />
                    </div>
                  </label>

                  <button
                    type="submit"
                    disabled={loading}
                    className="btn-wipe w-full border border-ink bg-ink py-2.5 text-xs font-semibold uppercase tracking-wider text-paper transition disabled:opacity-50"
                  >
                    {loading ? "Signing in…" : "Sign In"}
                  </button>
                </form>
              )}

              {mode === "signup" && step === "email" && (
                <form onSubmit={handleSendOtp} className="mt-5 space-y-4">
                  <label className="block">
                    <span className="meta-label mb-1.5 block text-ink-muted">Email address</span>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-ink-muted" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@domain.com"
                        className="w-full border border-rule bg-plate py-2.5 pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted/60 focus:border-ink focus:outline-none"
                      />
                    </div>
                  </label>
                  <button
                    type="submit"
                    disabled={loading || cooldown > 0}
                    className="btn-wipe flex w-full items-center justify-center gap-2 border border-ink bg-ink py-2.5 text-xs font-semibold uppercase tracking-wider text-paper transition disabled:opacity-50"
                  >
                    {loading ? "Sending code…" : cooldown > 0 ? `Wait ${cooldown}s` : "Send Verification OTP"}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </form>
              )}

              {mode === "signup" && step === "verify" && (
                <form onSubmit={handleSignup} className="mt-5 space-y-4">
                  <div className="flex items-center justify-between border border-rule bg-ledger px-3 py-2 text-xs">
                    <span className="truncate font-mono text-ink">{email}</span>
                    <button
                      type="button"
                      onClick={() => setStep("email")}
                      className="text-[11px] font-medium text-vermilion hover:underline"
                    >
                      Change
                    </button>
                  </div>

                  <label className="block">
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="meta-label text-ink-muted">6-Digit OTP</span>
                      <button
                        type="button"
                        disabled={cooldown > 0 || loading}
                        onClick={() => handleSendOtp()}
                        className="text-[11px] font-medium text-vermilion disabled:text-ink-muted"
                      >
                        {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
                      </button>
                    </div>
                    <div className="relative">
                      <KeyRound className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-ink-muted" />
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        required
                        value={otp}
                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                        placeholder="000000"
                        className="w-full border border-rule bg-plate py-2.5 pl-9 pr-3 font-mono text-sm tracking-[0.28em] text-ink focus:border-ink focus:outline-none"
                      />
                    </div>
                  </label>

                  <label className="block">
                    <span className="meta-label mb-1.5 block text-ink-muted">Create password</span>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-ink-muted" />
                      <input
                        type="password"
                        minLength={6}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="At least 6 characters"
                        className="w-full border border-rule bg-plate py-2.5 pl-9 pr-3 text-sm text-ink focus:border-ink focus:outline-none"
                      />
                    </div>
                  </label>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full border border-teal bg-teal py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-[#14473e] disabled:opacity-50"
                  >
                    {loading ? "Verifying…" : "Verify & Create Account"}
                  </button>
                </form>
              )}

              {mode === "forgot" && (
                <form onSubmit={handleForgot} className="mt-5 space-y-4">
                  <label className="block">
                    <span className="meta-label mb-1.5 block text-ink-muted">Account email</span>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@domain.com"
                      className="w-full border border-rule bg-plate px-3 py-2.5 text-sm text-ink focus:border-ink focus:outline-none"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full border border-ink bg-ink py-2.5 text-xs font-semibold uppercase tracking-wider text-paper transition hover:bg-vermilion hover:border-vermilion disabled:opacity-50"
                  >
                    {loading ? "Sending…" : "Send Reset Link"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode("login")}
                    className="w-full text-center text-xs text-ink-muted hover:text-ink"
                  >
                    Back to Sign In
                  </button>
                </form>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
