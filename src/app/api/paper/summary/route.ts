import { NextResponse } from "next/server";
import { getOrGenerateDetailedSummary } from "@/lib/summarizer";
import { z } from "zod";

const SummarySchema = z.object({
  paperId: z.string().min(1).max(200),
  title: z.string().min(1).max(600),
  abstract: z.string().max(15000).optional(),
  venue: z.string().max(300).optional(),
  category: z.string().max(200).optional(),
  pdfUrl: z.string().nullable().optional(),
  forceRegenerate: z.boolean().optional(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = SummarySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid summary request payload." }, { status: 400 });
    }

    const summary = await getOrGenerateDetailedSummary({
      paperId: parsed.data.paperId,
      title: parsed.data.title,
      abstract: parsed.data.abstract || "",
      venue: parsed.data.venue,
      category: parsed.data.category,
      pdfUrl: parsed.data.pdfUrl,
      forceRegenerate: parsed.data.forceRegenerate,
    });

    return NextResponse.json(summary);
  } catch (error) {
    console.error("Summary API error:", error);
    return NextResponse.json({ error: "Failed to generate paper summary." }, { status: 500 });
  }
}
