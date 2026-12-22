import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { getCurrentUser } from "@/lib/auth";
import { getUserSavedDatasets, saveUserDataset, removeUserSavedDataset } from "@/lib/db";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ datasets: getUserSavedDatasets(user.id) });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please sign in to save datasets." }, { status: 401 });

  try {
    const body = await req.json();
    const { datasetId, name, description, source, dataType, mlTask, license, url, downloadUrl } = body;
    if (!datasetId || !name) {
      return NextResponse.json({ error: "Missing dataset fields." }, { status: 400 });
    }
    saveUserDataset({
      id: crypto.randomUUID(),
      userId: user.id,
      datasetId: String(datasetId),
      name: String(name),
      description: String(description || ""),
      source: String(source || "Repository"),
      dataType: String(dataType || "Other"),
      mlTask: String(mlTask || "Other"),
      license: String(license || "See source"),
      url: String(url || ""),
      downloadUrl: downloadUrl ? String(downloadUrl) : null,
    });
    return NextResponse.json({ success: true, message: "Dataset saved." });
  } catch (err) {
    console.error("Save dataset error:", err);
    return NextResponse.json({ error: "Failed to save dataset." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const datasetId = new URL(req.url).searchParams.get("datasetId");
  if (!datasetId) return NextResponse.json({ error: "Dataset ID required." }, { status: 400 });
  removeUserSavedDataset(user.id, datasetId);
  return NextResponse.json({ success: true, message: "Dataset removed." });
}
