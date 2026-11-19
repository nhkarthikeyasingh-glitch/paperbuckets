import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { searchAcademicPapers } from "@/lib/academic-api";
import { segregatePapers } from "@/lib/segregation";
import { getCurrentUser } from "@/lib/auth";
import { recordSearchHistory } from "@/lib/db";
import { SearchResponse } from "@/lib/types";

export async function GET(req: Request) {
  const startTime = Date.now();
  const { searchParams } = new URL(req.url);
  const query = searchParams.get("q") || "";

  if (!query.trim()) {
    return NextResponse.json({ error: "Search query is required." }, { status: 400 });
  }

  try {
    // 1. Gather papers across parallel academic APIs
    const { papers: rawPapers, googleScholarUrl, sourcesQueried } = await searchAcademicPapers(query);

    // 2. Segregate papers into dynamic sub-approach buckets
    const { buckets, categorizedPapers } = segregatePapers(query, rawPapers);

    // 3. Save to user search history if authenticated
    try {
      const user = await getCurrentUser();
      if (user) {
        const bucketTitles = buckets.map((b) => b.title);
        recordSearchHistory(
          crypto.randomUUID(),
          user.id,
          "paper",
          query.trim(),
          categorizedPapers.length,
          bucketTitles
        );
      }
    } catch {
      // non-fatal
    }

    const tookMs = Date.now() - startTime;
    const response: SearchResponse = {
      query: query.trim(),
      totalCount: categorizedPapers.length,
      buckets,
      papers: categorizedPapers,
      sourcesQueried,
      googleScholarUrl,
      webResourcesCount: categorizedPapers.filter((p) => p.sources.includes("Web Discovery")).length,
      tookMs,
    };

    return NextResponse.json(response);
  } catch (error: any) {
    console.error("Search API error:", error);
    return NextResponse.json({ error: "Failed to perform deep research search." }, { status: 500 });
  }
}
