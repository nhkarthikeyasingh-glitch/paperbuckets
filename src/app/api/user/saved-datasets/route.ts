import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { getCurrentUser } from "@/lib/auth";
import { getUserSavedDatasets, saveUserDataset, removeUserSavedDataset } from "@/lib/db";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const datasets = getUserSavedDatasets(user.id);
  return NextResponse.json({ datasets });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in to save datasets." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { datasetId, name, description, source, dataType, mlTask, url, downloadUrl } = body;

    if (!datasetId || !name) {
      return NextResponse.json({ error: "Missing required dataset fields." }, { status: 400 });
    }

    const recordId = crypto.randomUUID();
    saveUserDataset({
      id: recordId,
      userId: user.id,
      datasetId,
      name,
      description: description || "",
      source: source || "External Repository",
      dataType: dataType || "Tabular",
      mlTask: mlTask || "Classification",
      url: url || "",
      downloadUrl: downloadUrl || null,
    });

    return NextResponse.json({ success: true, message: "Dataset saved to your library." });
  } catch (err: any) {
    console.error("Save dataset error:", err);
    return NextResponse.json({ error: "Failed to save dataset." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const datasetId = searchParams.get("datasetId");

    if (!datasetId) {
      return NextResponse.json({ error: "Dataset ID is required." }, { status: 400 });
    }

    removeUserSavedDataset(user.id, datasetId);
    return NextResponse.json({ success: true, message: "Dataset removed from saved items." });
  } catch (err: any) {
    console.error("Delete dataset error:", err);
    return NextResponse.json({ error: "Failed to delete saved dataset." }, { status: 500 });
  }
}
