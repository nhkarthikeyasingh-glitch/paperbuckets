import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { getCurrentUser } from "@/lib/auth";
import {
  getUserCollections,
  createCollection,
  deleteCollection,
  toggleCollectionPaper,
} from "@/lib/db";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ collections: getUserCollections(user.id) });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please sign in to manage collections." }, { status: 401 });
  try {
    const body = await req.json();
    if (body?.action === "toggle" && body.collectionId && body.paperId) {
      const added = toggleCollectionPaper(
        crypto.randomUUID(),
        user.id,
        String(body.collectionId),
        String(body.paperId)
      );
      return NextResponse.json({ success: true, added, collections: getUserCollections(user.id) });
    }
    const name = String(body?.name || "").trim();
    if (!name) return NextResponse.json({ error: "Collection name is required." }, { status: 400 });
    createCollection(
      crypto.randomUUID(),
      user.id,
      name.slice(0, 80),
      String(body?.description || "").slice(0, 240),
      String(body?.color || "#C44323")
    );
    return NextResponse.json({ success: true, collections: getUserCollections(user.id) });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Failed to update collection." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Collection ID required." }, { status: 400 });
  deleteCollection(user.id, id);
  return NextResponse.json({ success: true, collections: getUserCollections(user.id) });
}
