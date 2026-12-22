import React, { Suspense } from "react";
import type { Metadata } from "next";
import ResearchWorkspace from "@/components/ResearchWorkspace";

export const metadata: Metadata = {
  title: "Research Papers",
  description:
    "Search OpenAlex, arXiv, Semantic Scholar, and Crossref in parallel on PaperBuckets. Organize papers into dynamic sub-approach buckets, compare studies, and export citations.",
};

export default function ResearchPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-editorial px-4 py-20 font-mono text-xs text-ink-muted">
          Loading research workspace…
        </div>
      }
    >
      <ResearchWorkspace />
    </Suspense>
  );
}
