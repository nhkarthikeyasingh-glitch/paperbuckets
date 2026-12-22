import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { getCurrentUser } from "@/lib/auth";
import { getUserSavedPapers, saveUserPaper, removeUserSavedPaper } from "@/lib/db";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ papers: getUserSavedPapers(user.id) });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please sign in to save papers." }, { status: 401 });

  try {
    const body = await req.json();
    const { paperId, title, authors, year, venue, doi, url, pdfUrl, category, abstract, citationCount, sources, openAccess, summary } = body;
    if (!paperId || !title) {
      return NextResponse.json({ error: "Missing required paper fields." }, { status: 400 });
    }

    saveUserPaper({
      id: crypto.randomUUID(),
      userId: user.id,
      paperId: String(paperId),
      title: String(title),
      authors: Array.isArray(authors) ? authors.join(", ") : String(authors || ""),
      year: typeof year === "number" ? year : null,
      venue: String(venue || "Unknown venue"),
      doi: doi ? String(doi) : null,
      url: String(url || ""),
      pdfUrl: pdfUrl ? String(pdfUrl) : null,
      category: String(category || "Unclassified"),
      abstract: String(abstract || ""),
      citationCount: typeof citationCount === "number" ? citationCount : null,
      sources: Array.isArray(sources) ? sources.map(String) : [],
      openAccess: Boolean(openAccess),
      summary: summary ? String(summary) : null,
    });
    return NextResponse.json({ success: true, message: "Saved to your library." });
  } catch (err) {
    console.error("Save paper error:", err);
    return NextResponse.json({ error: "Failed to save paper." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const paperId = new URL(req.url).searchParams.get("paperId");
  if (!paperId) return NextResponse.json({ error: "Paper ID required." }, { status: 400 });
  removeUserSavedPaper(user.id, paperId);
  return NextResponse.json({ success: true, message: "Removed from library." });
}
