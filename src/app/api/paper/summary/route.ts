import { NextResponse } from "next/server";
import { getOrGeneratePaperSummary } from "@/lib/summarizer";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { paperId, title, abstract, venue, category } = body;

    if (!paperId || !title) {
      return NextResponse.json({ error: "Paper ID and Title are required." }, { status: 400 });
    }

    const summary = await getOrGeneratePaperSummary({
      paperId,
      title,
      abstract: abstract || "",
      venue,
      category,
    });

    return NextResponse.json(summary);
  } catch (error: any) {
    console.error("Summary API error:", error);
    return NextResponse.json({ error: "Failed to generate paper summary." }, { status: 500 });
  }
}
