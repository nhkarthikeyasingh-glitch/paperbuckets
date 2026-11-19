import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getUserSearchHistory } from "@/lib/db";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ history: [] });
  }

  const history = getUserSearchHistory(user.id, 12);
  return NextResponse.json({ history });
}
