import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getUserSearchHistory, deleteHistoryItem, clearUserHistory } from "@/lib/db";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ history: [] });
  }

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type") as "paper" | "dataset" | undefined;

  const history = getUserSearchHistory(user.id, type, 30);
  return NextResponse.json({ history });
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const historyId = searchParams.get("id");
  const clearAll = searchParams.get("clearAll") === "true";

  if (clearAll) {
    clearUserHistory(user.id);
    return NextResponse.json({ success: true, message: "Search history cleared." });
  }

  if (historyId) {
    deleteHistoryItem(user.id, historyId);
    return NextResponse.json({ success: true, message: "History entry removed." });
  }

  return NextResponse.json({ error: "Missing ID or clearAll flag." }, { status: 400 });
}
