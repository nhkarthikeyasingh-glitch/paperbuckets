import { NextResponse } from "next/server";

export async function GET() {
  const envStatus = {
    aiProvider: process.env.GEMINI_API_KEY
      ? "Google Gemini (configured)"
      : process.env.GROQ_API_KEY
        ? "Groq (configured)"
        : "Built-in extractive fallback (no API key)",
    webDiscovery: process.env.TAVILY_API_KEY
      ? "Tavily Search (configured)"
      : process.env.BRAVE_SEARCH_API_KEY
        ? "Brave Search (configured)"
        : "Not configured (optional)",
    emailOtp: process.env.RESEND_API_KEY
      ? "Resend Email (configured)"
      : "Not configured (local dev console mode only)",
    database: process.env.DATABASE_URL
      ? "PostgreSQL URL set (Prisma ready; local runtime uses SQLite)"
      : "Local SQLite (WAL mode)",
    semanticScholarKey: Boolean(process.env.SEMANTIC_SCHOLAR_API_KEY),
    googleVerification: Boolean(
      process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION &&
        !process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION.includes("placeholder")
    ),
  };

  return NextResponse.json({
    ok: true,
    timestamp: new Date().toISOString(),
    providers: [
      { name: "OpenAlex", kind: "academic", auth: "Free polite pool", status: "active" },
      { name: "arXiv", kind: "academic", auth: "Free public export API", status: "active" },
      { name: "Crossref", kind: "academic", auth: "Free polite pool", status: "active" },
      { name: "Semantic Scholar", kind: "academic", auth: envStatus.semanticScholarKey ? "API key set" : "Free shared tier", status: "active" },
      { name: "Europe PMC", kind: "academic", auth: "Free public REST API", status: "active" },
      { name: "DOAJ", kind: "academic", auth: "Free open-access journal API", status: "active" },
      { name: "Unpaywall", kind: "resolver", auth: "Free OA PDF resolver (DOI lookup)", status: "active" },
      { name: "Hugging Face Datasets", kind: "dataset", auth: "Free public API", status: "active" },
      { name: "OpenML", kind: "dataset", auth: "Free public API", status: "active" },
      { name: "Zenodo", kind: "dataset", auth: "Free public API", status: "active" },
      { name: "Figshare", kind: "dataset", auth: "Free public API", status: "active" },
      { name: "Harvard Dataverse", kind: "dataset", auth: "Free public API", status: "active" },
      { name: "Google Scholar", kind: "external", auth: "External search link only", status: "external" },
    ],
    envStatus,
  });
}
