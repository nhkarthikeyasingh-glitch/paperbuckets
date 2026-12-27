import type { Metadata, Viewport } from "next";
import "./globals.css";
import AppProvider from "@/components/AppProvider";

const rawSiteUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
const siteUrl = rawSiteUrl.startsWith("http") ? rawSiteUrl : "http://localhost:3000";
const gscToken = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || "";
const hasRealGsc = Boolean(
  gscToken && !gscToken.includes("placeholder") && !gscToken.includes("REPLACE")
);

export const viewport: Viewport = {
  themeColor: "#FFFFFF",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "PaperBuckets — Research Paper Search, Direct Fetch & Approach Buckets",
    template: "%s · PaperBuckets",
  },
  description:
    "PaperBuckets fetches real research papers from OpenAlex, arXiv, Crossref, Semantic Scholar, Europe PMC, and DOAJ, resolves any DOI, arXiv ID, PubMed ID, or URL directly inside the app, organizes literature by method, and connects ML datasets.",
  keywords: [
    "PaperBuckets",
    "research paper search",
    "fetch paper by DOI",
    "arXiv PDF reader",
    "OpenAlex search",
    "Europe PMC",
    "DOAJ",
    "machine learning datasets",
  ],
  authors: [{ name: "PaperBuckets" }],
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  alternates: { canonical: "/" },
  openGraph: {
    title: "PaperBuckets — Research Paper Search, Direct Fetch & Approach Buckets",
    description:
      "Search 6 open academic APIs, fetch any paper by DOI/arXiv/PubMed/URL directly in-app, read open-access PDFs, and browse 5 real ML dataset repositories.",
    url: siteUrl,
    siteName: "PaperBuckets",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "PaperBuckets — Research Paper Search, Direct Fetch & Approach Buckets",
    description:
      "Free multi-source academic paper search, direct DOI/arXiv/URL fetcher, open-access PDF reader, and dataset discovery.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
        />
        {/*
          Google Search Console verification:
          Set NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION in your environment with a real token.
        */}
        {hasRealGsc && <meta name="google-site-verification" content={gscToken} />}
      </head>
      <body className="min-h-screen bg-white text-ink antialiased selection:bg-vermilion selection:text-white">
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
