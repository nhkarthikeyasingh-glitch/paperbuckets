"use client";

import React, { useEffect, useRef, useState } from "react";

interface ClusterPreset {
  id: string;
  label: string;
  query: string;
  buckets: { name: string; color: string; x: number; y: number }[];
}

const PRESETS: ClusterPreset[] = [
  {
    id: "detection",
    label: "Object Detection",
    query: "object detection",
    buckets: [
      { name: "YOLO / 1-Stage", color: "#E4002B", x: 0.28, y: 0.30 },
      { name: "CNN / 2-Stage", color: "#15803D", x: 0.72, y: 0.30 },
      { name: "Transformers", color: "#002FA7", x: 0.30, y: 0.72 },
      { name: "Hybrid Fusion", color: "#A46C18", x: 0.72, y: 0.70 },
    ],
  },
  {
    id: "cooling",
    label: "Battery Cooling",
    query: "battery cooling",
    buckets: [
      { name: "Liquid Plates", color: "#002FA7", x: 0.26, y: 0.32 },
      { name: "PCM Buffers", color: "#E4002B", x: 0.72, y: 0.28 },
      { name: "Air / Passive", color: "#4E6230", x: 0.30, y: 0.72 },
      { name: "Heat Pipes", color: "#A46C18", x: 0.72, y: 0.72 },
    ],
  },
  {
    id: "solar",
    label: "Solar Vehicles",
    query: "solar car",
    buckets: [
      { name: "PV & MPPT", color: "#A46C18", x: 0.26, y: 0.30 },
      { name: "Powertrain", color: "#E4002B", x: 0.74, y: 0.30 },
      { name: "Aerodynamics", color: "#15803D", x: 0.30, y: 0.72 },
      { name: "Battery TMS", color: "#002FA7", x: 0.72, y: 0.72 },
    ],
  },
];

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  bucketIdx: number;
  radius: number;
  phase: number;
}

export default function ApproachConstellation({
  onSelectQuery,
}: {
  onSelectQuery?: (q: string) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [presetIdx, setPresetIdx] = useState(0);
  const presetRef = useRef(0);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  useEffect(() => {
    presetRef.current = presetIdx;
  }, [presetIdx]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = 480;
    let height = 420;
    let dpr = 1;
    let rafId = 0;
    let isVisible = true;

    const particles: Particle[] = Array.from({ length: 44 }, (_, i) => {
      const bucketIdx = i % 4;
      const angle = (i / 44) * Math.PI * 2;
      return {
        x: 0.5 + Math.cos(angle) * 0.28,
        y: 0.5 + Math.sin(angle) * 0.28,
        vx: 0,
        vy: 0,
        bucketIdx,
        radius: 2.8 + (i % 4) * 1.1,
        phase: i * 0.63,
      };
    });

    const resize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(280, Math.floor(rect.width));
      height = Math.max(280, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    let resizeRaf = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(resize);
    });
    ro.observe(container);

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    io.observe(container);

    let tick = 0;

    const draw = () => {
      if (!isVisible && !reducedMotion) {
        rafId = requestAnimationFrame(draw);
        return;
      }

      tick += 0.014;
      const preset = PRESETS[presetRef.current];
      ctx.clearRect(0, 0, width, height);

      // Subtle architectural coordinate grid
      ctx.strokeStyle = "rgba(20, 22, 21, 0.055)";
      ctx.lineWidth = 1;
      const step = 48;
      for (let gx = step; gx < width; gx += step) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, height);
        ctx.stroke();
      }
      for (let gy = step; gy < height; gy += step) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(width, gy);
        ctx.stroke();
      }

      // Crosshair axes
      ctx.strokeStyle = "rgba(20, 22, 21, 0.14)";
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(width / 2, 16);
      ctx.lineTo(width / 2, height - 16);
      ctx.moveTo(16, height / 2);
      ctx.lineTo(width - 16, height / 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Update & draw bucket target rings
      preset.buckets.forEach((b, bi) => {
        const bx = b.x * width;
        const by = b.y * height;
        const ringR = Math.min(width, height) * 0.17;

        ctx.beginPath();
        ctx.arc(bx, by, ringR, 0, Math.PI * 2);
        ctx.strokeStyle = `${b.color}38`;
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(bx, by, 3, 0, Math.PI * 2);
        ctx.fillStyle = b.color;
        ctx.fill();

        // Subtle label
        ctx.font = '500 10px "IBM Plex Mono", ui-monospace, monospace';
        ctx.fillStyle = "#0A0A0A";
        ctx.textAlign = "center";
        ctx.fillText(
          `0${bi + 1} · ${b.name.toUpperCase()}`,
          bx,
          by - ringR - 8
        );
      });

      // Update particles
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const b = preset.buckets[p.bucketIdx];
        const orbitR = 0.04 + ((i % 7) * 0.013);
        const angle = p.phase + (reducedMotion ? 0 : tick * (0.45 + (i % 3) * 0.15));
        const tx = b.x + Math.cos(angle) * orbitR;
        const ty = b.y + Math.sin(angle * 1.1) * (orbitR * 0.9);

        if (reducedMotion) {
          p.x = tx;
          p.y = ty;
        } else {
          p.vx += (tx - p.x) * 0.032;
          p.vy += (ty - p.y) * 0.032;

          if (pointerRef.current.active) {
            const dx = p.x - pointerRef.current.x;
            const dy = p.y - pointerRef.current.y;
            const distSq = dx * dx + dy * dy;
            if (distSq > 0.0001 && distSq < 0.035) {
              const force = (0.035 - distSq) * 0.14;
              p.vx += (dx / Math.sqrt(distSq)) * force;
              p.vy += (dy / Math.sqrt(distSq)) * force;
            }
          }

          p.vx *= 0.84;
          p.vy *= 0.84;
          p.x += p.vx;
          p.y += p.vy;
        }
      }

      // Draw delicate connecting chords inside same bucket
      ctx.lineWidth = 0.8;
      for (let i = 0; i < particles.length; i++) {
        const a = particles[i];
        const ax = a.x * width;
        const ay = a.y * height;
        const color = preset.buckets[a.bucketIdx].color;
        for (let j = i + 1; j < particles.length; j++) {
          const b = particles[j];
          if (a.bucketIdx !== b.bucketIdx) continue;
          const bx = b.x * width;
          const by = b.y * height;
          const d = Math.hypot(ax - bx, ay - by);
          if (d < 62) {
            ctx.strokeStyle = `${color}28`;
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
            ctx.stroke();
          }
        }
      }

      // Draw paper nodes
      for (const p of particles) {
        const px = p.x * width;
        const py = p.y * height;
        const color = preset.buckets[p.bucketIdx].color;
        ctx.beginPath();
        ctx.arc(px, py, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      cancelAnimationFrame(rafId);
      cancelAnimationFrame(resizeRaf);
      ro.disconnect();
      io.disconnect();
    };
  }, [presetIdx]);

  const active = PRESETS[presetIdx];

  return (
    <div className="flex flex-col border border-ink bg-plate">
      {/* Plate Header */}
      <div className="flex items-center justify-between border-b border-rule px-4 py-2.5">
        <span className="meta-label text-ink-muted">FIG. 01 — Approach Segregation Map</span>
        <span className="meta-label flex items-center gap-1.5 text-teal">
          <span className="h-1.5 w-1.5 rounded-full bg-teal" />
          Live Diagram
        </span>
      </div>

      {/* Canvas Stage */}
      <div
        ref={containerRef}
        className="relative aspect-[4/3] w-full bg-[#faf8f3] cursor-crosshair select-none"
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          pointerRef.current = {
            x: (e.clientX - rect.left) / rect.width,
            y: (e.clientY - rect.top) / rect.height,
            active: true,
          };
        }}
        onMouseLeave={() => {
          pointerRef.current.active = false;
        }}
      >
        <canvas
          ref={canvasRef}
          className="h-full w-full block"
          aria-label={`Interactive visualization of research papers clustered into ${active.label} approaches`}
        />
        <span className="meta-label pointer-events-none absolute bottom-3 left-3 border border-rule bg-[#FFFFFF]/95 px-2 py-1 text-[9px] text-ink-muted">
          Move cursor to perturb nodes
        </span>
      </div>

      {/* Preset Domain Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-rule bg-ledger px-4 py-3">
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((preset, idx) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => setPresetIdx(idx)}
              className={`border px-2.5 py-1 font-mono text-[11px] transition ${
                idx === presetIdx
                  ? "border-ink bg-ink text-paper"
                  : "border-rule bg-plate text-ink-muted hover:border-ink hover:text-ink"
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        {onSelectQuery && (
          <button
            type="button"
            onClick={() => onSelectQuery(active.query)}
            className="meta-label link-ink shrink-0 whitespace-nowrap text-vermilion"
          >
            Run query ↗
          </button>
        )}
      </div>
    </div>
  );
}
