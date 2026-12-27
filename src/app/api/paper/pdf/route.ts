import dns from "node:dns/promises";
import net from "node:net";
import { NextResponse } from "next/server";

const MAX_PDF_BYTES = 25 * 1024 * 1024; // 25 MB safety cap
const TIMEOUT_MS = 10000;
const MAX_REDIRECTS = 4;

function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const norm = ip.toLowerCase();
    if (norm === "::" || norm === "::1") return true;
    if (norm.startsWith("fc") || norm.startsWith("fd") || norm.startsWith("fe8") || norm.startsWith("fe9") || norm.startsWith("fea") || norm.startsWith("feb")) {
      return true;
    }
    if (norm.startsWith("::ffff:")) return isPrivateIp(norm.replace("::ffff:", ""));
    return false;
  }
  return true;
}

async function assertPublicHttp(raw: string): Promise<URL> {
  const parsed = new URL(raw);
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("Unsupported protocol");
  }
  const host = parsed.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) {
    throw new Error("Blocked local host");
  }
  if (net.isIP(host)) {
    if (isPrivateIp(host)) throw new Error("Blocked private IP");
    return parsed;
  }
  const records = await dns.lookup(host, { all: true });
  if (records.length === 0) throw new Error("DNS resolution failed");
  for (const r of records) {
    if (isPrivateIp(r.address)) throw new Error("Resolved to private IP");
  }
  return parsed;
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const target = searchParams.get("url") || "";
  const download = searchParams.get("download") === "1";

  if (!target) {
    return NextResponse.json({ error: "Missing url parameter." }, { status: 400 });
  }

  let current: URL;
  try {
    current = await assertPublicHttp(target);
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Invalid URL." }, { status: 400 });
  }

  try {
    let upstream: Response | null = null;
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
      upstream = await fetch(current.toString(), {
        signal: controller.signal,
        headers: {
          "User-Agent": "PaperBuckets/3.0 (Open-Access PDF Reader)",
          Accept: "application/pdf,*/*;q=0.5",
        },
        redirect: "manual",
      });
      clearTimeout(timer);

      if (upstream.status >= 300 && upstream.status < 400) {
        const loc = upstream.headers.get("location");
        if (!loc || hop === MAX_REDIRECTS) throw new Error("Too many redirects");
        current = await assertPublicHttp(new URL(loc, current).toString());
        continue;
      }
      break;
    }

    if (!upstream || !upstream.ok) {
      return NextResponse.json(
        { error: "Open-access PDF could not be fetched directly from publisher." },
        { status: 502 }
      );
    }

    const contentType = (upstream.headers.get("content-type") || "").toLowerCase();
    const contentLength = Number(upstream.headers.get("content-length") || 0);
    if (contentLength > MAX_PDF_BYTES) {
      return NextResponse.json({ error: "PDF exceeds 25 MB inline viewer limit." }, { status: 413 });
    }
    if (!contentType.includes("pdf") && !current.pathname.toLowerCase().endsWith(".pdf")) {
      return NextResponse.json(
        { error: "Remote URL did not return a PDF stream (may require publisher login)." },
        { status: 415 }
      );
    }

    const buf = await upstream.arrayBuffer();
    if (buf.byteLength > MAX_PDF_BYTES) {
      return NextResponse.json({ error: "PDF exceeds 25 MB inline viewer limit." }, { status: 413 });
    }

    return new NextResponse(buf, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": download ? 'attachment; filename="paper.pdf"' : "inline",
        "Cache-Control": "public, max-age=3600",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.name === "AbortError" ? "PDF fetch timed out." : "Unable to stream PDF." },
      { status: 502 }
    );
  }
}
