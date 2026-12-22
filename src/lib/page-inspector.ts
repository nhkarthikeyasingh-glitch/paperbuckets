import dns from "node:dns/promises";
import net from "node:net";
import { getCachedPaperDetails, setCachedPaperDetails } from "./db";

export interface InspectedPageDetails {
  url: string;
  statusCode: number;
  accessible: boolean;
  pageTitle: string;
  metaDescription: string;
  detectedPdfUrl: string | null;
  serverType: string | null;
  fetchedAt: number;
  note?: string;
}

const MAX_RESPONSE_BYTES = 512 * 1024; // 512 KB cap
const MAX_REDIRECTS = 3;
const TIMEOUT_MS = 4000;

function isPrivateOrReservedIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split(".").map(Number);
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true; // link-local / cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    if (a >= 224) return true; // multicast/reserved
    return false;
  }
  if (net.isIPv6(ip)) {
    const norm = ip.toLowerCase();
    if (norm === "::" || norm === "::1") return true;
    if (norm.startsWith("fc") || norm.startsWith("fd")) return true; // ULA
    if (norm.startsWith("fe8") || norm.startsWith("fe9") || norm.startsWith("fea") || norm.startsWith("feb")) {
      return true; // link-local
    }
    if (norm.startsWith("::ffff:")) {
      return isPrivateOrReservedIp(norm.replace("::ffff:", ""));
    }
    return false;
  }
  return true;
}

async function assertSafePublicUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("Invalid URL format");
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("Unsupported protocol");
  }

  const host = parsed.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    throw new Error("Blocked local hostname");
  }

  if (net.isIP(host)) {
    if (isPrivateOrReservedIp(host)) {
      throw new Error("Blocked private IP address");
    }
    return parsed;
  }

  try {
    const records = await dns.lookup(host, { all: true });
    if (records.length === 0) throw new Error("DNS resolution failed");
    for (const r of records) {
      if (isPrivateOrReservedIp(r.address)) {
        throw new Error("Resolved to restricted network address");
      }
    }
  } catch (err: any) {
    throw new Error(err?.message || "Hostname resolution failed");
  }

  return parsed;
}

async function readBodyLimited(res: Response, maxBytes: number): Promise<string> {
  const reader = res.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        total += value.byteLength;
        if (total > maxBytes) {
          chunks.push(value.subarray(0, Math.max(0, maxBytes - (total - value.byteLength))));
          await reader.cancel();
          break;
        }
        chunks.push(value);
      }
    }
  } catch {
    // ignore partial stream errors
  }
  const merged = new Uint8Array(chunks.reduce((acc, c) => acc + c.byteLength, 0));
  let offset = 0;
  for (const c of chunks) {
    merged.set(c, offset);
    offset += c.byteLength;
  }
  return new TextDecoder("utf-8", { fatal: false }).decode(merged);
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export async function inspectPaperPage(paperId: string, url: string): Promise<InspectedPageDetails> {
  const cached = getCachedPaperDetails(paperId);
  if (cached) {
    try {
      const parsed = JSON.parse(cached.full_data) as InspectedPageDetails;
      // 24h TTL
      if (Date.now() - parsed.fetchedAt < 24 * 60 * 60 * 1000) {
        return parsed;
      }
    } catch {
      // fall through
    }
  }

  let currentUrl: URL;
  try {
    currentUrl = await assertSafePublicUrl(url);
  } catch (err: any) {
    return {
      url,
      statusCode: 400,
      accessible: false,
      pageTitle: "Inspection Blocked",
      metaDescription: "Only public HTTP(S) publication URLs can be inspected.",
      detectedPdfUrl: null,
      serverType: null,
      fetchedAt: Date.now(),
      note: err?.message || "Blocked unsafe URL",
    };
  }

  try {
    let res: Response | null = null;
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
      res = await fetch(currentUrl.toString(), {
        signal: controller.signal,
        headers: {
          "User-Agent": "PaperBuckets/2.0 (Open Academic Research Indexer; +https://paperbuckets.app)",
          Accept: "text/html,application/xhtml+xml,application/pdf",
        },
        redirect: "manual",
      });
      clearTimeout(timeout);

      if (res.status >= 300 && res.status < 400) {
        const location = res.headers.get("location");
        if (!location || hop === MAX_REDIRECTS) {
          throw new Error("Redirect limit exceeded");
        }
        const nextUrl = new URL(location, currentUrl).toString();
        currentUrl = await assertSafePublicUrl(nextUrl);
        continue;
      }
      break;
    }

    if (!res) throw new Error("No response received");

    const contentType = res.headers.get("content-type") || "";
    const serverType = res.headers.get("server");

    if (contentType.includes("application/pdf") || currentUrl.pathname.toLowerCase().endsWith(".pdf")) {
      const pdfResult: InspectedPageDetails = {
        url: currentUrl.toString(),
        statusCode: res.status,
        accessible: res.ok,
        pageTitle: "Direct PDF Document",
        metaDescription: "Open-access scientific PDF stream detected directly at this endpoint.",
        detectedPdfUrl: res.ok ? currentUrl.toString() : null,
        serverType,
        fetchedAt: Date.now(),
      };
      setCachedPaperDetails(paperId, JSON.stringify(pdfResult));
      return pdfResult;
    }

    if (!contentType.includes("text/html") && !contentType.includes("application/xhtml")) {
      const genericResult: InspectedPageDetails = {
        url: currentUrl.toString(),
        statusCode: res.status,
        accessible: res.ok,
        pageTitle: "External Resource",
        metaDescription: `Returned content type: ${contentType || "unknown"}. Open the original link in your browser.`,
        detectedPdfUrl: null,
        serverType,
        fetchedAt: Date.now(),
      };
      return genericResult;
    }

    const html = await readBodyLimited(res, MAX_RESPONSE_BYTES);
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    const pageTitle = titleMatch ? decodeHtmlEntities(titleMatch[1]).slice(0, 180) : "Publication Portal";

    const descMatch =
      html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i) ||
      html.match(/<meta[^>]*property=["']og:description["'][^>]*content=["']([^"']+)["']/i) ||
      html.match(/<meta[^>]*name=["']citation_abstract["'][^>]*content=["']([^"']+)["']/i);
    const metaDescription = descMatch
      ? decodeHtmlEntities(descMatch[1]).slice(0, 420)
      : "No public meta description exposed by this publisher page.";

    const citationPdfMatch = html.match(
      /<meta[^>]*name=["']citation_pdf_url["'][^>]*content=["']([^"']+)["']/i
    );
    let detectedPdfUrl = citationPdfMatch ? decodeHtmlEntities(citationPdfMatch[1]) : null;
    if (detectedPdfUrl) {
      try {
        const resolved = new URL(detectedPdfUrl, currentUrl);
        if (resolved.protocol === "https:" || resolved.protocol === "http:") {
          detectedPdfUrl = resolved.toString();
        } else {
          detectedPdfUrl = null;
        }
      } catch {
        detectedPdfUrl = null;
      }
    }

    const result: InspectedPageDetails = {
      url: currentUrl.toString(),
      statusCode: res.status,
      accessible: res.ok,
      pageTitle,
      metaDescription,
      detectedPdfUrl,
      serverType,
      fetchedAt: Date.now(),
    };
    setCachedPaperDetails(paperId, JSON.stringify(result));
    return result;
  } catch (err: any) {
    return {
      url: currentUrl.toString(),
      statusCode: 0,
      accessible: false,
      pageTitle: "Publisher Gateway Restricted",
      metaDescription:
        "Direct automated inspection was unavailable or timed out safely. You can open the original publication page in a new tab.",
      detectedPdfUrl: null,
      serverType: null,
      fetchedAt: Date.now(),
      note:
        err?.name === "AbortError"
          ? "Inspection timed out safely (4s threshold)"
          : err?.message || "Gateway restriction",
    };
  }
}
