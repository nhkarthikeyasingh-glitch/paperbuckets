import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { getCurrentUser } from "@/lib/auth";
import { getUserNotes, upsertUserNote, deleteUserNote } from "@/lib/db";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const paperId = new URL(req.url).searchParams.get("paperId") || undefined;
  return NextResponse.json({ notes: getUserNotes(user.id, paperId) });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please sign in to save notes." }, { status: 401 });
  try {
    const body = await req.json();
    const paperId = String(body?.paperId || "").trim();
    const content = String(body?.content || "").slice(0, 15000);
    if (!paperId) return NextResponse.json({ error: "Paper ID required." }, { status: 400 });
    const updatedAt = upsertUserNote(
      crypto.randomUUID(),
      user.id,
      paperId,
      String(body?.paperTitle || "").slice(0, 300),
      content
    );
    return NextResponse.json({ success: true, updatedAt });
  } catch {
    return NextResponse.json({ error: "Failed to save note." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const paperId = new URL(req.url).searchParams.get("paperId");
  if (!paperId) return NextResponse.json({ error: "Paper ID required." }, { status: 400 });
  deleteUserNote(user.id, paperId);
  return NextResponse.json({ success: true });
}
