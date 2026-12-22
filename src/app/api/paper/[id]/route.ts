import { NextResponse } from "next/server";
import { getStoredPaperById, getCachedPaperSummary } from "@/lib/db";
import { searchAcademicPapers } from "@/lib/academic-api";
import { segregatePapers } from "@/lib/segregation";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const decodedId = decodeURIComponent(id);
  const paper = getStoredPaperById(decodedId);

  if (!paper) {
    return NextResponse.json({ error: "Paper not found in local index." }, { status: 404 });
  }

  let cachedSummary = null;
  const rawCache = getCachedPaperSummary(decodedId);
  if (rawCache?.raw_summary) {
    try {
      cachedSummary = { ...JSON.parse(rawCache.raw_summary), cached: true };
    } catch {
      // ignore
    }
  }

  // Lightweight related paper query using top title keywords
  let related: typeof paper[] = [];
  try {
    const keywords = paper.title
      .replace(/[^a-zA-Z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 4)
      .slice(0, 4)
      .join(" ");
    if (keywords) {
      const rel = await searchAcademicPapers(keywords);
      const { categorizedPapers } = await segregatePapers(keywords, rel.papers);
      related = categorizedPapers.filter((p) => p.id !== paper.id && p.title !== paper.title).slice(0, 4);
    }
  } catch {
    // non-fatal
  }

  return NextResponse.json({ paper, cachedSummary, related });
}
