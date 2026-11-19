import { NextResponse } from "next/server";
import { inspectPaperPage } from "@/lib/page-inspector";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { paperId, url } = body;

    if (!paperId || !url) {
      return NextResponse.json({ error: "Paper ID and URL are required." }, { status: 400 });
    }

    const details = await inspectPaperPage(paperId, url);
    return NextResponse.json(details);
  } catch (error: any) {
    console.error("Inspect API error:", error);
    return NextResponse.json({ error: "Failed to inspect paper page." }, { status: 500 });
  }
}
