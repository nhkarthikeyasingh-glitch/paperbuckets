"use client";

import React, { useEffect, useRef } from "react";

type GlassHandle = {
  update?: (props: Record<string, any>) => void;
  unmount?: () => void;
};

let glassModulePromise: Promise<any> | null = null;

function loadGlassEngine(): Promise<any> {
  if (!glassModulePromise) {
    const bundleUrl = "/liquid-glass-ui/liquid-glass-ui.js";
    glassModulePromise = import(/* webpackIgnore: true */ bundleUrl);
  }
  return glassModulePromise;
}

export function LiquidGlassButton({
  label,
  material = "clear",
  size = "md",
  tint = 0.08,
  className = "",
  style,
  onClick,
}: {
  label: string;
  material?: "clear" | "tinted";
  size?: "sm" | "md" | "lg" | "xl";
  tint?: number;
  className?: string;
  style?: React.CSSProperties;
  onClick?: () => void;
}) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const handleRef = useRef<GlassHandle | null>(null);
  const onClickRef = useRef(onClick);
  onClickRef.current = onClick;

  useEffect(() => {
    let cancelled = false;
    const el = hostRef.current;
    if (!el) return;

    loadGlassEngine()
      .then((mod) => {
        if (cancelled || !hostRef.current) return;
        handleRef.current = mod.mount(
          hostRef.current,
          mod.GlassButton,
          {
            material,
            size,
            tint: material === "clear" ? tint : undefined,
            className,
            style,
            onClick: () => onClickRef.current?.(),
          },
          label
        );
      })
      .catch(() => {
        // Fallback button stays visible inside hostRef if module fails
      });

    return () => {
      cancelled = true;
      handleRef.current?.unmount?.();
      handleRef.current = null;
    };
  }, [label, material, size, tint, className, style]);

  return (
    <div ref={hostRef} className="inline-flex items-center justify-center">
      <button
        type="button"
        onClick={() => onClickRef.current?.()}
        className={`pb-glass rounded-full px-5 py-2.5 text-sm font-semibold text-ink ${className}`}
      >
        {label}
      </button>
    </div>
  );
}

export function LiquidGlassBadge({
  label,
  className = "",
}: {
  label: string;
  className?: string;
}) {
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    let handle: GlassHandle | null = null;
    const el = hostRef.current;
    if (!el) return;

    loadGlassEngine()
      .then((mod) => {
        if (cancelled || !hostRef.current) return;
        handle = mod.mount(hostRef.current, mod.GlassBadge, { className }, label);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      handle?.unmount?.();
    };
  }, [label, className]);

  return (
    <div ref={hostRef} className="inline-flex">
      <span className={`pb-glass rounded-full px-3 py-1 font-mono text-[11px] text-ink ${className}`}>
        {label}
      </span>
    </div>
  );
}
