"use client";

import React, { useState } from "react";
import type { TimelinePoint } from "@/lib/types";

export default function ResearchTimeline({
  points,
  onSelectYear,
  activeYear,
}: {
  points: TimelinePoint[];
  onSelectYear?: (year: number | null) => void;
  activeYear?: number | null;
}) {
  const [hovered, setHovered] = useState<TimelinePoint | null>(null);

  if (!points || points.length === 0) return null;

  const maxCount = Math.max(...points.map((p) => p.count), 1);
  const w = 640;
  const h = 116;
  const padX = 14;
  const padBottom = 26;
  const padTop = 16;
  const plotW = w - padX * 2;
  const plotH = h - padBottom - padTop;
  const gap = 6;
  const barW = Math.max(8, (plotW - gap * (points.length - 1)) / points.length);

  return (
    <div className="border border-rule bg-plate p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="meta-label text-ink-muted">Publication Timeline</span>
          <p className="mt-0.5 text-xs text-ink-muted">
            Click a bar to filter by year ({points[0].year}–{points[points.length - 1].year}).
          </p>
        </div>
        <div className="font-mono text-xs tabular-nums text-ink">
          {hovered ? (
            <span>
              <strong>{hovered.year}</strong> · {hovered.count} paper{hovered.count === 1 ? "" : "s"}
              {hovered.citations > 0 ? ` · ${hovered.citations.toLocaleString()} cites` : ""}
            </span>
          ) : activeYear ? (
            <button
              type="button"
              onClick={() => onSelectYear?.(null)}
              className="text-vermilion underline underline-offset-4"
            >
              Year: {activeYear} (Clear)
            </button>
          ) : (
            <span className="text-ink-muted">Hover or click year</span>
          )}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="h-28 w-full overflow-visible"
        role="img"
        aria-label="Publication timeline chart"
      >
        {/* Baseline */}
        <line
          x1={padX}
          y1={h - padBottom}
          x2={w - padX}
          y2={h - padBottom}
          stroke="var(--line-strong)"
          strokeWidth="1"
        />

        {points.map((pt, i) => {
          const barH = Math.max(4, (pt.count / maxCount) * plotH);
          const x = padX + i * (barW + gap);
          const y = h - padBottom - barH;
          const isActive = activeYear === pt.year;
          const isHov = hovered?.year === pt.year;
          const showLabel =
            points.length <= 12 || i === 0 || i === points.length - 1 || i % Math.ceil(points.length / 8) === 0;

          return (
            <g
              key={pt.year}
              onMouseEnter={() => setHovered(pt)}
              onMouseLeave={() => setHovered(null)}
              onClick={() => onSelectYear?.(isActive ? null : pt.year)}
              className="cursor-pointer"
            >
              <rect
                x={x}
                y={y}
                width={barW}
                height={barH}
                rx="3"
                fill={isActive ? "var(--accent)" : isHov ? "var(--mint)" : "var(--ink)"}
                fillOpacity={isActive || isHov ? 0.95 : 0.65}
              />
              {showLabel && (
                <text
                  x={x + barW / 2}
                  y={h - 8}
                  textAnchor="middle"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                  fill="var(--mute)"
                >
                  {pt.year}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
