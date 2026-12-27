"use client";

import React, { useEffect, useRef } from "react";

interface Node {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  tint: "core" | "accent" | "mint";
}

export default function AmbientAtomsCanvas({
  theme,
  className = "",
}: {
  theme: "dark" | "light";
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let w = 0;
    let h = 0;
    let nodes: Node[] = [];
    const mouse = { x: -999, y: -999 };

    const init = () => {
      const parent = canvas.parentElement;
      w = parent ? parent.clientWidth : window.innerWidth;
      h = parent ? parent.clientHeight : 720;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = w < 640 ? 34 : 68;
      nodes = Array.from({ length: count }, (_, i) => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.42,
        vy: (Math.random() - 0.5) * 0.42,
        r: 1.2 + Math.random() * 1.9,
        tint: i % 5 === 0 ? "accent" : i % 11 === 0 ? "mint" : "core",
      }));
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      const isDark = theme === "dark";
      const coreRgb = isDark ? "226,232,240" : "15,23,42";
      const accentRgb = isDark ? "129,140,248" : "79,70,229";
      const mintRgb = isDark ? "52,211,153" : "5,150,105";
      const linkDist = w < 640 ? 95 : 138;

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (!reduced) {
          n.x += n.vx;
          n.y += n.vy;

          // Subtle cursor attraction/drift
          const mdx = mouse.x - n.x;
          const mdy = mouse.y - n.y;
          const md = Math.hypot(mdx, mdy);
          if (md < 170 && md > 8) {
            n.x += (mdx / md) * 0.35;
            n.y += (mdy / md) * 0.35;
          }

          if (n.x < 0 || n.x > w) n.vx *= -1;
          if (n.y < 0 || n.y > h) n.vy *= -1;
        }
      }

      // Draw bonds
      ctx.lineWidth = 0.85;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < linkDist * linkDist) {
            const alpha = (1 - Math.sqrt(d2) / linkDist) * (isDark ? 0.16 : 0.13);
            ctx.strokeStyle = `rgba(${a.tint === "accent" || b.tint === "accent" ? accentRgb : coreRgb},${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      // Draw atoms
      for (const n of nodes) {
        const rgb = n.tint === "mint" ? mintRgb : n.tint === "accent" ? accentRgb : coreRgb;
        const alpha = n.tint === "core" ? (isDark ? 0.38 : 0.3) : isDark ? 0.72 : 0.55;
        ctx.fillStyle = `rgba(${rgb},${(alpha * 0.28).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r * 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(${rgb},${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reduced) raf = requestAnimationFrame(draw);
    };

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
    };

    const onLeave = () => {
      mouse.x = -999;
      mouse.y = -999;
    };

    let resizeTimer = 0;
    const onResize = () => {
      cancelAnimationFrame(resizeTimer);
      resizeTimer = requestAnimationFrame(init);
    };

    init();
    draw();
    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerleave", onLeave);

    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(resizeTimer);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerleave", onLeave);
    };
  }, [theme]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  );
}
