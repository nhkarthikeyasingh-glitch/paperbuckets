import React, { Suspense } from "react";
import type { Metadata } from "next";
import DatasetsWorkspace from "@/components/DatasetsWorkspace";

export const metadata: Metadata = {
  title: "Dataset Discovery",
  description:
    "Discover real machine learning and scientific datasets across Hugging Face, OpenML, Zenodo, Figshare, and Harvard Dataverse with license, format, and task filtering.",
};

export default function DatasetsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-editorial px-4 py-20 font-mono text-xs text-ink-muted">
          Loading dataset archives…
        </div>
      }
    >
      <DatasetsWorkspace />
    </Suspense>
  );
}
