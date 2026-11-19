"use client";

import React from "react";
import { SubApproachBucket } from "@/lib/types";
import {
  Layers,
  Zap,
  Sun,
  Wind,
  BatteryCharging,
  Compass,
  Droplets,
  ThermometerSnowflake,
  Cpu,
  Radio,
  Boxes,
  Flame,
  Atom,
  Activity,
  Maximize2,
  ShieldAlert,
} from "lucide-react";

// Icon mapper for dynamic buckets
const ICON_MAP: Record<string, React.ElementType> = {
  Layers,
  Zap,
  Sun,
  Wind,
  BatteryCharging,
  Compass,
  Droplets,
  ThermometerSnowflake,
  Cpu,
  Radio,
  Boxes,
  Flame,
  Atom,
  Activity,
  Maximize2,
  ShieldAlert,
};

interface BucketTabsProps {
  buckets: SubApproachBucket[];
  selectedBucketId: string | null;
  totalPaperCount: number;
  onSelectBucket: (bucketId: string | null) => void;
}

export default function BucketTabs({
  buckets,
  selectedBucketId,
  totalPaperCount,
  onSelectBucket,
}: BucketTabsProps) {
  if (buckets.length === 0) return null;

  const currentBucket = buckets.find((b) => b.id === selectedBucketId);

  return (
    <div className="mb-8 w-full">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center space-x-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Sub-Approach Buckets
          </span>
          <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[11px] font-mono text-slate-300">
            {buckets.length} Discovered Clusters
          </span>
        </div>
        <span className="text-xs text-slate-500 hidden sm:inline">
          Click an approach to isolate matching papers
        </span>
      </div>

      {/* Horizontal Scrollable Tabs */}
      <div className="flex space-x-2.5 overflow-x-auto pb-2 scrollbar-thin">
        {/* All Approaches Tab */}
        <button
          onClick={() => onSelectBucket(null)}
          className={`flex shrink-0 items-center space-x-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition border ${
            selectedBucketId === null
              ? "bg-blue-600 text-white border-blue-500 shadow-md shadow-blue-600/30"
              : "bg-slate-900/80 text-slate-300 border-slate-800 hover:border-slate-700 hover:text-white"
          }`}
        >
          <Layers className="h-4 w-4" />
          <span>All Approaches</span>
          <span className="ml-1 rounded-full bg-black/30 px-2 py-0.5 text-[10px] font-mono">
            {totalPaperCount}
          </span>
        </button>

        {/* Dynamic Sub-approach Buckets */}
        {buckets.map((bucket) => {
          const IconComponent = ICON_MAP[bucket.icon] || Boxes;
          const isSelected = selectedBucketId === bucket.id;

          return (
            <button
              key={bucket.id}
              onClick={() => onSelectBucket(bucket.id)}
              className={`flex shrink-0 items-center space-x-2.5 rounded-xl px-4 py-2.5 text-xs font-medium transition border ${
                isSelected
                  ? "bg-slate-800 text-white shadow-lg"
                  : "bg-slate-900/80 text-slate-300 border-slate-800 hover:border-slate-700 hover:text-white"
              }`}
              style={{
                borderColor: isSelected ? bucket.color : undefined,
                boxShadow: isSelected ? `0 0 15px -3px ${bucket.color}40` : undefined,
              }}
            >
              <span
                className="flex h-5 w-5 items-center justify-center rounded-lg text-white"
                style={{ backgroundColor: `${bucket.color}33`, color: bucket.color }}
              >
                <IconComponent className="h-3.5 w-3.5" />
              </span>
              <span className="font-semibold">{bucket.title}</span>
              <span
                className="rounded-full px-2 py-0.5 text-[10px] font-mono font-bold"
                style={{
                  backgroundColor: `${bucket.color}22`,
                  color: bucket.color,
                }}
              >
                {bucket.paperCount}
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected Bucket Detail Banner */}
      {currentBucket && (
        <div
          className="mt-3.5 rounded-xl border p-3.5 text-xs transition animate-in fade-in slide-in-from-top-1"
          style={{
            borderColor: `${currentBucket.color}40`,
            backgroundColor: `${currentBucket.color}0d`,
          }}
        >
          <div className="flex items-center space-x-2 font-bold mb-1" style={{ color: currentBucket.color }}>
            <span>Focus Approach: {currentBucket.title}</span>
            <span className="text-slate-400">•</span>
            <span className="text-slate-300 font-normal">
              Showing all {currentBucket.paperCount} matching research papers
            </span>
          </div>
          <p className="text-slate-300 leading-relaxed">{currentBucket.description}</p>
        </div>
      )}
    </div>
  );
}
