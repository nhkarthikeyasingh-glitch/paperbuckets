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

export async function inspectPaperPage(paperId: string, url: string): Promise<InspectedPageDetails> {
  if (!url || !url.startsWith("http")) {
    return {
      url,
      statusCode: 400,
      accessible: false,
      pageTitle: "Invalid URL",
      metaDescription: "The specified URL is not a valid web address.",
      detectedPdfUrl: null,
      serverType: null,
      fetchedAt: Date.now(),
    };
  }

  // 1. Check cache
  const cached = getCachedPaperDetails(paperId);
  if (cached) {
    try {
      return JSON.parse(cached.full_data);
    } catch {
      // ignore
    }
  }

  // 2. Fetch safely with 4-second timeout and bot-friendly header
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);

    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 PaperBuckets/1.0",
        Accept: "text/html,application/xhtml+xml,application/pdf",
      },
      redirect: "follow",
    });
    clearTimeout(timeout);

    const contentType = res.headers.get("content-type") || "";
    const serverType = res.headers.get("server");

    // If direct PDF
    if (contentType.includes("application/pdf") || url.endsWith(".pdf")) {
      const result: InspectedPageDetails = {
        url,
        statusCode: res.status,
        accessible: res.ok,
        pageTitle: "Direct PDF Document",
        metaDescription: "Open-access scientific document stream.",
        detectedPdfUrl: url,
        serverType,
        fetchedAt: Date.now(),
      };
      setCachedPaperDetails(paperId, JSON.stringify(result));
      return result;
    }

    const html = await res.text();

    // Extract title
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    const pageTitle = titleMatch ? titleMatch[1].trim() : "Publication Portal";

    // Extract meta description
    const descMatch =
      html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i) ||
      html.match(/<meta[^>]*property=["']og:description["'][^>]*content=["']([^"']+)["']/i);
    const metaDescription = descMatch ? descMatch[1].trim() : "Scientific publication page and metadata record.";

    // Detect open access PDF links in meta tags (standard Google Scholar / Highwire tags)
    const citationPdfMatch =
      html.match(/<meta[^>]*name=["']citation_pdf_url["'][^>]*content=["']([^"']+)["']/i) ||
      html.match(/href=["']([^"']+\.pdf)["']/i);
    let detectedPdfUrl = citationPdfMatch ? citationPdfMatch[1] : null;

    if (detectedPdfUrl && !detectedPdfUrl.startsWith("http")) {
      try {
        detectedPdfUrl = new URL(detectedPdfUrl, url).toString();
      } catch {
        detectedPdfUrl = null;
      }
    }

    const result: InspectedPageDetails = {
      url,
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
    const fallback: InspectedPageDetails = {
      url,
      statusCode: 0,
      accessible: false,
      pageTitle: "Protected / Publisher Gateway",
      metaDescription: "Direct automated inspection was throttled or restricted by publisher security policies. Original publication is accessible via the direct web link.",
      detectedPdfUrl: null,
      serverType: null,
      fetchedAt: Date.now(),
      note: err?.name === "AbortError" ? "Inspection timed out safely (4s threshold)" : "Publisher gateway challenge",
    };
    return fallback;
  }
}
