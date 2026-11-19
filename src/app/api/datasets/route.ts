import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { searchDatasets } from "@/lib/dataset-api";
import { getCurrentUser } from "@/lib/auth";
import { recordSearchHistory } from "@/lib/db";
import { DatasetSearchResponse } from "@/lib/types";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const query = searchParams.get("q") || "";

  if (!query.trim()) {
    return NextResponse.json({ error: "Dataset search query is required." }, { status: 400 });
  }

  try {
    const result: DatasetSearchResponse = await searchDatasets(query);

    // Save to user search history if signed in
    try {
      const user = await getCurrentUser();
      if (user) {
        const catTitles = result.categories.map((c) => c.title);
        recordSearchHistory(
          crypto.randomUUID(),
          user.id,
          "dataset",
          query.trim(),
          result.totalCount,
          catTitles
        );
      }
    } catch {
      // non-fatal
    }

    return NextResponse.json(result);
  } catch (error: any) {
    console.error("Dataset search API error:", error);
    return NextResponse.json({ error: "Failed to search datasets across repositories." }, { status: 500 });
  }
}
