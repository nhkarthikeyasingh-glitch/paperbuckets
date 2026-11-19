import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { getCurrentUser } from "@/lib/auth";
import { getUserSavedPapers, saveUserPaper, removeUserSavedPaper } from "@/lib/db";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const papers = getUserSavedPapers(user.id);
  return NextResponse.json({ papers });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in to save papers." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { paperId, title, authors, year, venue, doi, url, pdfUrl, category, summary } = body;

    if (!paperId || !title) {
      return NextResponse.json({ error: "Missing required paper fields." }, { status: 400 });
    }

    const recordId = crypto.randomUUID();
    saveUserPaper({
      id: recordId,
      userId: user.id,
      paperId,
      title,
      authors: Array.isArray(authors) ? authors.join(", ") : (authors || ""),
      year: year || new Date().getFullYear(),
      venue: venue || "Academic Publication",
      doi: doi || null,
      url: url || "",
      pdfUrl: pdfUrl || null,
      category: category || "General",
      summary: summary || null,
    });

    return NextResponse.json({ success: true, message: "Paper saved to your research library." });
  } catch (err: any) {
    console.error("Save paper error:", err);
    return NextResponse.json({ error: "Failed to save paper." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const paperId = searchParams.get("paperId");

    if (!paperId) {
      return NextResponse.json({ error: "Paper ID is required." }, { status: 400 });
    }

    removeUserSavedPaper(user.id, paperId);
    return NextResponse.json({ success: true, message: "Paper removed from saved items." });
  } catch (err: any) {
    console.error("Delete paper error:", err);
    return NextResponse.json({ error: "Failed to delete saved paper." }, { status: 500 });
  }
}
