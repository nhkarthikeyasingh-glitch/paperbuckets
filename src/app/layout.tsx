import type { Metadata } from "next";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_APP_URL || "https://paperbuckets.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "PaperBuckets — Deep-Research Discovery & Approach Segregation",
  description:
    "PaperBuckets is a free, deep-research discovery and paper reading platform for any topic. Gathers academic papers across open scientific databases, automatically segregates them into clear sub-approach categories, provides an in-app reader with open-access PDFs, and generates structured 3-point summaries.",
  keywords: [
    "PaperBuckets",
    "academic research",
    "paper discovery",
    "approach segregation",
    "scientific papers",
    "open access pdf reader",
    "research summarizer",
    "solar car research",
    "battery cooling papers",
  ],
  authors: [{ name: "PaperBuckets Team" }],
  creator: "PaperBuckets",
  publisher: "PaperBuckets",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  alternates: {
    canonical: siteUrl,
  },
  openGraph: {
    title: "PaperBuckets — Deep-Research Discovery & Approach Segregation",
    description:
      "Explore any scientific or engineering field on PaperBuckets. Automatically separates literature into distinct sub-approach categories with instant in-app reading and cached summaries.",
    url: siteUrl,
    siteName: "PaperBuckets",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "PaperBuckets — Deep-Research Discovery & Approach Segregation",
    description:
      "Free scientific paper discovery and sub-approach segregation web platform. Instant in-app PDF reader and structured takeaways.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const gscCode = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || "";

  return (
    <html lang="en" className="dark">
      <head>
        {/* Canonical link */}
        <link rel="canonical" href={siteUrl} />

        {/* 
          GOOGLE SEARCH CONSOLE VERIFICATION:
          Replace the content attribute with your verification string from Google Search Console,
          or configure NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION in your .env.local file.
        */}
        <meta
          name="google-site-verification"
          content={gscCode || "REPLACE_WITH_YOUR_GOOGLE_SEARCH_CONSOLE_VERIFICATION_CODE"}
        />
      </head>
      <body className="min-h-screen bg-[#090d16] text-slate-100 antialiased selection:bg-blue-600 selection:text-white">
        {children}
      </body>
    </html>
  );
}
