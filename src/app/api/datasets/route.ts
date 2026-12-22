import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { searchDatasets } from "@/lib/dataset-api";
import { getCurrentUser } from "@/lib/auth";
import { recordSearchHistory, getSearchCache, setSearchCache } from "@/lib/db";
import { DatasetSearchResponse } from "@/lib/types";

const DATASET_CACHE_TTL_MS = 30 * 60 * 1000;

export async function GET(req: Request) {
  const startTime = Date.now();
  const { searchParams } = new URL(req.url);
  const query = (searchParams.get("q") || "").trim();
  const skipCache = searchParams.get("refresh") === "1";

  if (!query) {
    return NextResponse.json({ error: "Dataset search query is required." }, { status: 400 });
  }

  try {
    const cacheKey = `datasets:${query.toLowerCase()}`;
    let result: DatasetSearchResponse | null = null;

    if (!skipCache) {
      const cached = getSearchCache<DatasetSearchResponse>(cacheKey);
      if (cached) {
        result = { ...cached, cached: true, tookMs: Date.now() - startTime };
      }
    }

    if (!result) {
      const live = await searchDatasets(query);
      result = {
        query,
        totalCount: live.datasets.length,
        categories: live.categories,
        datasets: live.datasets,
        sourcesQueried: live.sourcesQueried,
        providerStatuses: live.providerStatuses,
        cached: false,
        tookMs: Date.now() - startTime,
      };
      if (live.datasets.length > 0) {
        setSearchCache(cacheKey, result, DATASET_CACHE_TTL_MS);
      }
    }

    try {
      const user = await getCurrentUser();
      if (user) {
        recordSearchHistory(
          crypto.randomUUID(),
          user.id,
          "dataset",
          query,
          result.totalCount,
          result.categories.map((c) => c.title)
        );
      }
    } catch {
      // ignore
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("Dataset search error:", error);
    return NextResponse.json(
      { error: "Failed to search dataset repositories." },
      { status: 500 }
    );
  }
}
