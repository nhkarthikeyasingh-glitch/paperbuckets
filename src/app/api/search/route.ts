import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { searchAcademicPapers } from "@/lib/academic-api";
import { segregatePapers } from "@/lib/segregation";
import { getCurrentUser } from "@/lib/auth";
import {
  recordSearchHistory,
  getSearchCache,
  setSearchCache,
  upsertPapersBatch,
} from "@/lib/db";
import { SearchResponse } from "@/lib/types";

const SEARCH_CACHE_TTL_MS = 20 * 60 * 1000; // 20 min

export async function GET(req: Request) {
  const startTime = Date.now();
  const { searchParams } = new URL(req.url);
  const query = (searchParams.get("q") || "").trim();
  const skipCache = searchParams.get("refresh") === "1";

  if (!query) {
    return NextResponse.json({ error: "Search query is required." }, { status: 400 });
  }
  if (query.length > 200) {
    return NextResponse.json({ error: "Query is too long (max 200 characters)." }, { status: 400 });
  }

  try {
    const cacheKey = `papers:${query.toLowerCase()}`;
    let responseData: SearchResponse | null = null;

    if (!skipCache) {
      const cached = getSearchCache<SearchResponse>(cacheKey);
      if (cached) {
        responseData = { ...cached, cached: true, tookMs: Date.now() - startTime };
      }
    }

    if (!responseData) {
      const { papers: rawPapers, totalFound, duplicatesRemoved, googleScholarUrl, sourcesQueried, providerStatuses } =
        await searchAcademicPapers(query);

      const { buckets, categorizedPapers, method, insights } = await segregatePapers(
        query,
        rawPapers
      );

      // Persist papers so /papers/[id] deep links always resolve cleanly
      try {
        upsertPapersBatch(categorizedPapers);
      } catch (e) {
        console.warn("Could not persist papers batch:", e);
      }

      responseData = {
        query,
        totalFound,
        totalCount: categorizedPapers.length,
        duplicatesRemoved,
        buckets,
        papers: categorizedPapers,
        sourcesQueried,
        providerStatuses,
        categorizationMethod: method,
        googleScholarUrl,
        webResourcesCount: categorizedPapers.filter((p) => p.sourceKind === "web").length,
        insights,
        cached: false,
        tookMs: Date.now() - startTime,
      };

      if (categorizedPapers.length > 0) {
        setSearchCache(cacheKey, responseData, SEARCH_CACHE_TTL_MS);
      }
    }

    // Record history for authenticated user (non-fatal)
    try {
      const user = await getCurrentUser();
      if (user) {
        recordSearchHistory(
          crypto.randomUUID(),
          user.id,
          "paper",
          query,
          responseData.totalCount,
          responseData.buckets.map((b) => b.title)
        );
      }
    } catch {
      // ignore
    }

    return NextResponse.json(responseData);
  } catch (error: any) {
    console.error("Search API error:", error);
    return NextResponse.json(
      { error: "Failed to gather research papers. Please try again." },
      { status: 500 }
    );
  }
}
