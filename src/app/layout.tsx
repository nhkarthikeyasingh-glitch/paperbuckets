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
  themeColor: "#f6f3ec",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "PaperBuckets — Deep-Research Discovery & Sub-Approach Segregation",
    template: "%s · PaperBuckets",
  },
  description:
    "PaperBuckets is a free deep-research workspace that gathers academic papers from OpenAlex, arXiv, Semantic Scholar, and Crossref, organizes literature into dynamic sub-approach buckets, links real ML datasets, and offers in-app reading with grounded summaries.",
  keywords: [
    "PaperBuckets",
    "academic research search",
    "research paper discovery",
    "sub-approach categorization",
    "open access PDF reader",
    "machine learning datasets",
    "scientific literature workspace",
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
    title: "PaperBuckets — Deep-Research Discovery & Sub-Approach Segregation",
    description:
      "Search any academic or engineering field across open indices, segregate literature into sub-approaches, explore real datasets, and read papers clearly in one workspace.",
    url: siteUrl,
    siteName: "PaperBuckets",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "PaperBuckets — Deep-Research Discovery & Sub-Approach Segregation",
    description:
      "Free multi-source academic paper discovery, dynamic approach buckets, and real ML dataset exploration.",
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
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=Instrument+Serif:ital@0;1&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
        />
        {/*
          GOOGLE SEARCH CONSOLE VERIFICATION
          Set NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION in your environment with the token from
          Google Search Console to emit the verification meta tag automatically.
        */}
        {hasRealGsc && <meta name="google-site-verification" content={gscToken} />}
      </head>
      <body className="paper-grain min-h-screen bg-paper text-ink antialiased selection:bg-vermilion selection:text-white">
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
