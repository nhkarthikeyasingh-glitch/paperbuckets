import React from "react";
import type { Metadata } from "next";
import LibraryWorkspace from "@/components/LibraryWorkspace";

export const metadata: Metadata = {
  title: "My Library",
  robots: { index: false, follow: false },
};

export default function LibraryPage() {
  return <LibraryWorkspace />;
}
