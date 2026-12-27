import { NextResponse } from "next/server";
import { z } from "zod";
import { fetchPaperDirectly } from "@/lib/paper-fetcher";
import { upsertPapersBatch } from "@/lib/db";

const FetchSchema = z.object({
  identifier: z.string().trim().min(3, "Enter a DOI, arXiv ID, PubMed ID, OpenAlex ID, or URL.").max(500),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = FetchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid identifier." },
        { status: 400 }
      );
    }

    const result = await fetchPaperDirectly(parsed.data.identifier);
    if (!result.paper) {
      return NextResponse.json(
        { error: result.error || "Paper not found.", kind: result.parsed.kind },
        { status: 404 }
      );
    }

    // Store immediately so /papers/[id] deep links and refresh work cleanly
    upsertPapersBatch([result.paper]);

    return NextResponse.json({
      success: true,
      kind: result.parsed.kind,
      paper: result.paper,
    });
  } catch (err) {
    console.error("Direct paper fetch error:", err);
    return NextResponse.json(
      { error: "Failed to fetch paper metadata." },
      { status: 500 }
    );
  }
}
