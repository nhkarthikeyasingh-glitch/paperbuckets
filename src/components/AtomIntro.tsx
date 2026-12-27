"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

interface Atom {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  tx: number;
  ty: number;
  r: number;
  delay: number;
  isIcon: boolean;
  tint: "core" | "accent" | "mint";
  swirl: number;
  phase: number;
}

function sampleLogoTargets(w: number, h: number): {
  x: number;
  y: number;
  isIcon: boolean;
  tint: "core" | "accent" | "mint";
}[] {
  const off = document.createElement("canvas");
  off.width = w;
  off.height = h;
  const octx = off.getContext("2d");
  if (!octx) return [];

  const isMobile = w < 640;
  const fontSize = isMobile
    ? Math.max(36, Math.min(54, Math.floor(w * 0.115)))
    : Math.max(58, Math.min(108, Math.floor(w * 0.075)));
  const iconSize = Math.round(fontSize * 0.92);
  const gap = Math.round(fontSize * 0.28);

  octx.font = `700 ${fontSize}px "Space Grotesk", Inter, system-ui, sans-serif`;
  octx.textBaseline = "middle";
  const text = "PaperBuckets";
  const textW = octx.measureText(text).width;
  const totalW = iconSize + gap + textW;
  const startX = Math.round((w - totalW) / 2);
  const centerY = Math.round(h / 2);

  // Draw crisp PaperBuckets geometric stacked-bucket icon in #00ff00 / #0066ff markers so we tag colors cleanly
  const ix = startX;
  const iy = Math.round(centerY - iconSize / 2);
  const pad = iconSize * 0.12;
  const barH = iconSize * 0.13;
  const innerW = iconSize - pad * 2;

  // Top frame ring
  octx.strokeStyle = "rgba(124,176,255,1)";
  octx.lineWidth = Math.max(2, iconSize * 0.055);
  octx.strokeRect(ix + 2, iy + 2, iconSize - 4, iconSize - 4);

  // 3 segmented bucket bars (mark)
  octx.fillStyle = "rgba(124,176,255,1)";
  octx.fillRect(ix + pad, iy + iconSize * 0.22, innerW, barH);
  octx.fillStyle = "rgba(79,214,160,1)"; // mint highlight bar
  octx.fillRect(ix + pad, iy + iconSize * 0.44, innerW * 0.62, barH);
  octx.fillStyle = "rgba(255,255,255,1)";
  octx.fillRect(ix + pad + innerW * 0.72, iy + iconSize * 0.44, innerW * 0.28, barH);
  octx.fillRect(ix + pad, iy + iconSize * 0.66, innerW * 0.42, barH);
  octx.fillStyle = "rgba(124,176,255,1)";
  octx.fillRect(ix + pad + innerW * 0.52, iy + iconSize * 0.66, innerW * 0.48, barH);

  // Wordmark
  octx.fillStyle = "rgba(255,255,255,1)";
  octx.fillText(text, startX + iconSize + gap, centerY + fontSize * 0.03);

  const img = octx.getImageData(0, 0, w, h).data;
  const step = isMobile ? 3 : 3;
  const points: {
    x: number;
    y: number;
    isIcon: boolean;
    tint: "core" | "accent" | "mint";
  }[] = [];

  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      const idx = (y * w + x) * 4;
      const a = img[idx + 3];
      if (a < 120) continue;
      const r = img[idx];
      const g = img[idx + 1];
      const b = img[idx + 2];
      const isIcon = x < startX + iconSize + gap * 0.3;
      let tint: "core" | "accent" | "mint" = "core";
      if (g > 180 && r < 150) tint = "mint";
      else if (b > 220 && r < 170) tint = "accent";
      points.push({ x, y, isIcon, tint });
    }
  }

  // Dense sampling so every letter of "PaperBuckets" locks razor-sharp!
  const maxAtoms = isMobile ? 860 : 1550;
  if (points.length <= maxAtoms) return points;
  const stride = points.length / maxAtoms;
  const sampled = [];
  for (let i = 0; i < maxAtoms; i++) {
    sampled.push(points[Math.floor(i * stride)]);
  }
  return sampled;
}

export default function AtomIntro({
  theme,
  playToken,
  onComplete,
}: {
  theme: "dark" | "light";
  playToken: number;
  onComplete: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [visible, setVisible] = useState(true);
  const [phaseLabel, setPhaseLabel] = useState("Initializing atoms");
  const doneRef = useRef(false);

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    try {
      sessionStorage.setItem("pb_intro_seen", "1");
    } catch {
      // ignore
    }
    setVisible(false);
    setTimeout(onComplete, 420);
  };

  useEffect(() => {
    doneRef.current = false;
    setVisible(true);
    setPhaseLabel("Atoms roaming");

    if (typeof window === "undefined") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      finish();
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      finish();
      return;
    }

    let raf = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = window.innerWidth;
    const H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isDark = theme === "dark";
    const bgCore = isDark ? "#111626" : "#e3e8fb";
    const bgEdge = isDark ? "#07090e" : "#f4f6fc";
    const coreRgb = isDark ? "242,245,252" : "15,23,42";
    const accentRgb = isDark ? "129,140,248" : "79,70,229";
    const mintRgb = isDark ? "52,211,153" : "5,150,105";

    const buildAtoms = () => {
      const targets = sampleLogoTargets(W, H);
      const atoms: Atom[] = targets.map((t) => {
        const angle = Math.random() * Math.PI * 2;
        const speed = 0.6 + Math.random() * 1.4;
        return {
          x: Math.random() * W,
          y: Math.random() * H,
          z: 0.45 + Math.random() * 0.9,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          tx: t.x,
          ty: t.y,
          r: t.isIcon ? 1.45 + Math.random() * 0.45 : 1.05 + Math.random() * 0.42,
          delay: Math.random() * 0.3,
          isIcon: t.isIcon,
          tint: t.tint,
          swirl: (Math.random() - 0.5) * 2.2,
          phase: Math.random() * Math.PI * 2,
        };
      });

      // Add 48 ambient free-floating field atoms that stay roaming gently
      for (let i = 0; i < 48; i++) {
        const a = Math.random() * Math.PI * 2;
        atoms.push({
          x: Math.random() * W,
          y: Math.random() * H,
          z: 0.35 + Math.random() * 0.7,
          vx: Math.cos(a) * 0.45,
          vy: Math.sin(a) * 0.45,
          tx: Math.random() * W,
          ty: Math.random() * H,
          r: 1 + Math.random() * 1.4,
          delay: 99,
          isIcon: false,
          tint: i % 4 === 0 ? "accent" : i % 7 === 0 ? "mint" : "core",
          swirl: 0,
          phase: Math.random() * Math.PI * 2,
        });
      }
      return atoms;
    };

    let atoms: Atom[] = buildAtoms();
    // Re-sample once Space Grotesk font finishes loading so wordmark matches pixel-perfectly
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!doneRef.current) {
          const fresh = sampleLogoTargets(W, H);
          fresh.forEach((pt, idx) => {
            if (atoms[idx] && atoms[idx].delay < 10) {
              atoms[idx].tx = pt.x;
              atoms[idx].ty = pt.y;
              atoms[idx].isIcon = pt.isIcon;
              atoms[idx].tint = pt.tint;
            }
          });
        }
      });
    }

    const start = performance.now();
    const T_ROAM_END = 1050;
    const T_LOCK = 2550;
    const T_EXIT = 3450;

    let labelState = 0;

    const tick = (now: number) => {
      if (doneRef.current) return;
      const elapsed = now - start;
      const sec = elapsed / 1000;

      if (elapsed > T_ROAM_END && labelState === 0) {
        labelState = 1;
        setPhaseLabel("Converging into PaperBuckets");
      } else if (elapsed > T_LOCK && labelState === 1) {
        labelState = 2;
        setPhaseLabel("Connected");
      }

      // Soft radial vignette backdrop
      const grad = ctx.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, Math.max(W, H) * 0.68);
      grad.addColorStop(0, bgCore);
      grad.addColorStop(1, bgEdge);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Subtle architectural grid fading in as atoms converge
      const gridAlpha = Math.min(1, elapsed / 1800) * (isDark ? 0.035 : 0.045);
      ctx.strokeStyle = isDark ? `rgba(255,255,255,${gridAlpha})` : `rgba(15,23,42,${gridAlpha})`;
      ctx.lineWidth = 1;
      const gs = 56;
      ctx.beginPath();
      for (let gx = (W % gs) / 2; gx < W; gx += gs) {
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, H);
      }
      for (let gy = (H % gs) / 2; gy < H; gy += gs) {
        ctx.moveTo(0, gy);
        ctx.lineTo(W, gy);
      }
      ctx.stroke();

      // Dynamic roaming atomic bonds (strong during roaming, gently fading as logo locks)
      const bondStrength = elapsed < T_ROAM_END ? 1 : Math.max(0.18, 1 - (elapsed - T_ROAM_END) / 1400);
      const maxBondDist = W < 640 ? 64 : 88;
      ctx.lineWidth = 0.8;
      for (let i = 0; i < Math.min(atoms.length, 150); i += 2) {
        const a = atoms[i];
        for (let j = i + 3; j < Math.min(atoms.length, 150); j += 3) {
          const b = atoms[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < maxBondDist * maxBondDist) {
            const d = Math.sqrt(d2);
            const alpha = (1 - d / maxBondDist) * 0.24 * bondStrength;
            ctx.strokeStyle = `rgba(${accentRgb},${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      // Pulse ring wave on logo lock-in!
      if (elapsed > T_LOCK - 120) {
        const p = Math.min(1, (elapsed - (T_LOCK - 120)) / 920);
        const radius = 40 + p * Math.min(W, 860) * 0.72;
        ctx.strokeStyle = `rgba(${accentRgb},${((1 - p) * 0.36).toFixed(3)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(W / 2, H / 2, radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Specular sheen position sweeping horizontally across assembled wordmark
      const sheenActive = elapsed > T_LOCK - 180;
      const sheenX = sheenActive ? W * 0.2 + ((elapsed - (T_LOCK - 180)) / 780) * W * 0.65 : -999;

      // Update and render atoms
      for (let i = 0; i < atoms.length; i++) {
        const a = atoms[i];
        const isAmbient = a.delay > 10;

        if (isAmbient || elapsed < T_ROAM_END + a.delay * 520) {
          a.x += a.vx + Math.sin(sec * 2.1 + a.phase) * 0.35;
          a.y += a.vy + Math.cos(sec * 1.8 + a.phase) * 0.35;
          if (a.x < -16) a.x = W + 16;
          if (a.x > W + 16) a.x = -16;
          if (a.y < -16) a.y = H + 16;
          if (a.y > H + 16) a.y = -16;
        } else {
          // Crisp spring lock onto exact stroke pixels of PaperBuckets
          const dx = a.tx - a.x;
          const dy = a.ty - a.y;
          const dist = Math.hypot(dx, dy);
          const pull = elapsed > T_LOCK ? 0.34 : 0.14;
          const swirlFactor = dist > 22 && elapsed < T_LOCK ? a.swirl * 0.01 : 0;
          a.vx = a.vx * 0.72 + dx * pull - dy * swirlFactor;
          a.vy = a.vy * 0.72 + dy * pull + dx * swirlFactor;
          a.x += a.vx;
          a.y += a.vy;
        }

        const rgb =
          a.tint === "mint" ? mintRgb : a.tint === "accent" ? accentRgb : coreRgb;
        const nearSheen = sheenActive && !isAmbient && Math.abs(a.x - sheenX) < 42;
        const alpha = isAmbient
          ? 0.26 + Math.sin(sec * 2.5 + a.phase) * 0.14
          : elapsed > T_LOCK - 100
            ? nearSheen
              ? 1
              : 0.94
            : 0.78;

        // Glow halo on icon/sheen/accent atoms
        if (nearSheen || a.tint !== "core" || (elapsed < T_LOCK && i % 5 === 0)) {
          ctx.fillStyle = `rgba(${rgb},${(alpha * 0.22).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(a.x, a.y, a.r * (nearSheen ? 3.2 : 2.3), 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = `rgba(${nearSheen ? accentRgb : rgb},${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(a.x, a.y, nearSheen ? a.r * 1.25 : a.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (elapsed >= T_EXIT) {
        finish();
        return;
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish();
    };
    window.addEventListener("keydown", onKey);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
    };
  }, [playToken, theme]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key={playToken}
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, filter: "blur(10px)", scale: 1.03 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[100] select-none overflow-hidden"
          aria-label="PaperBuckets atom merge opening animation"
        >
          <canvas ref={canvasRef} className="block h-full w-full" />

          {/* Bottom status & Skip intro frosted pill */}
          <div className="pointer-events-none fixed inset-x-0 bottom-6 flex items-center justify-between px-6">
            <span className="inline-flex items-center gap-2 font-mono text-[11px] text-ink-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-teal pb-live-dot" />
              {phaseLabel}
            </span>
            <button
              type="button"
              onClick={finish}
              className="pb-glass pointer-events-auto rounded-full px-4 py-2 font-mono text-xs font-medium text-ink transition hover:scale-105 active:scale-95"
            >
              Skip intro
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
