"use client";

import React from "react";

interface LiquidWaveButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  variant?: "primary" | "ghost";
  showBrackets?: boolean;
  className?: string;
  ariaLabel?: string;
}

/**
 * Compiler / research-scanner kinetic button.
 * Replaces the liquid wave fill with a crisp laser light-scan beam
 * and subtle code-bracket hover motion suited to academic research & coding.
 */
export default function LiquidWaveButton({
  children,
  onClick,
  type = "button",
  disabled = false,
  variant = "primary",
  showBrackets = true,
  className = "",
  ariaLabel,
}: LiquidWaveButtonProps) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={`pb-btn-scan px-5 py-2.5 text-xs tracking-tight disabled:opacity-50 ${
        variant === "ghost" ? "pb-btn-scan-ghost" : ""
      } ${className}`}
    >
      {showBrackets && (
        <span className="pb-bracket pb-bracket-l relative z-10" aria-hidden="true">
          [
        </span>
      )}
      <span className="relative z-10 inline-flex items-center gap-1.5">{children}</span>
      {showBrackets && (
        <span className="pb-bracket pb-bracket-r relative z-10" aria-hidden="true">
          ]
        </span>
      )}
    </button>
  );
}
