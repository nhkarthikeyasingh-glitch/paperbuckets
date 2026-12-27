import { PaperItem } from "./types";
import { inspectPaperPage } from "./page-inspector";

const TIMEOUT_MS = 8500;

function stripTags(input: string): string {
  return input
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function reconstructAbstract(
  invertedIndex: Record<string, number[]> | null | undefined
): string {
  if (!invertedIndex || typeof invertedIndex !== "object") return "";
  const words: { word: string; pos: number }[] = [];
  for (const [word, positions] of Object.entries(invertedIndex)) {
    if (!Array.isArray(positions)) continue;
    for (const pos of positions) words.push({ word, pos });
  }
  words.sort((a, b) => a.pos - b.pos);
  return words.map((w) => w.word).join(" ").trim();
}

function stableId(prefix: string, raw: string): string {
  const safe = raw
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 64);
  return `${prefix}_${safe || "item"}`;
}

async function fetchJson(url: string, headers: Record<string, string> = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "PaperBuckets/3.0 (https://paperbuckets.app)", ...headers },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchText(url: string) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "PaperBuckets/3.0" },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export type ParsedIdentifier =
  | { kind: "arxiv"; value: string }
  | { kind: "doi"; value: string }
  | { kind: "openalex"; value: string }
  | { kind: "pmid"; value: string }
  | { kind: "url"; value: string }
  | { kind: "unknown"; value: string };

export function parsePaperIdentifier(raw: string): ParsedIdentifier {
  const s = raw.trim();
  if (!s) return { kind: "unknown", value: s };

  // arXiv URL or prefix or bare modern ID (e.g., 1706.03762, 2305.10601v2, cs/0112017)
  const arxivUrl = s.match(/arxiv\.org\/(?:abs|pdf|html)\/([a-z\-]+\/\d{7}|\d{4}\.\d{4,5}(?:v\d+)?)/i);
  if (arxivUrl) return { kind: "arxiv", value: arxivUrl[1].replace(/\.pdf$/i, "") };
  const arxivPref = s.match(/^arxiv:\s*([a-z\-]+\/\d{7}|\d{4}\.\d{4,5}(?:v\d+)?)$/i);
  if (arxivPref) return { kind: "arxiv", value: arxivPref[1] };
  if (/^\d{4}\.\d{4,5}(?:v\d+)?$/.test(s)) return { kind: "arxiv", value: s };

  // OpenAlex ID or URL
  const oaMatch = s.match(/(?:openalex\.org\/)?(W\d{6,14})$/i);
  if (oaMatch) return { kind: "openalex", value: oaMatch[1].toUpperCase() };

  // PubMed / PMID
  const pmidUrl = s.match(/pubmed\.ncbi\.nlm\.nih\.gov\/(\d{4,10})/i);
  if (pmidUrl) return { kind: "pmid", value: pmidUrl[1] };
  const pmidPref = s.match(/^pmid:\s*(\d{4,10})$/i);
  if (pmidPref) return { kind: "pmid", value: pmidPref[1] };

  // DOI URL or prefix or bare 10.xxxx/...
  const doiMatch = s.match(/(?:https?:\/\/(?:dx\.)?doi\.org\/|doi:\s*)?(10\.\d{4,9}\/[^\s"<>]+)/i);
  if (doiMatch) return { kind: "doi", value: doiMatch[1].replace(/[.,;)\]]+$/, "") };

  if (/^https?:\/\//i.test(s)) return { kind: "url", value: s };
  return { kind: "unknown", value: s };
}

async function resolveArxiv(arxivId: string): Promise<PaperItem | null> {
  const xml = await fetchText(
    `https://export.arxiv.org/api/query?id_list=${encodeURIComponent(arxivId)}`
  );
  if (!xml) return null;
  const entry = xml.split("<entry>")[1];
  if (!entry) return null;
  const getTag = (tag: string) => {
    const m = entry.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i"));
    return m ? stripTags(m[1]) : "";
  };
  const title = getTag("title");
  if (!title || title.toLowerCase() === "error") return null;

  const abstract = getTag("summary");
  const published = getTag("published");
  const year = published && /^\d{4}/.test(published) ? parseInt(published.slice(0, 4), 10) : null;
  const authors = Array.from(
    entry.matchAll(/<author>[\s\S]*?<name>([\s\S]*?)<\/name>[\s\S]*?<\/author>/gi)
  )
    .map((m) => stripTags(m[1]))
    .filter(Boolean);
  const doiMatch = entry.match(/<arxiv:doi[^>]*>([\s\S]*?)<\/arxiv:doi>/i);
  const doi = doiMatch ? stripTags(doiMatch[1]) : null;
  const cats = Array.from(entry.matchAll(/<category[^>]*term=["']([^"']+)["']/gi)).map((m) => m[1]);
  const cleanId = arxivId.replace(/v\d+$/, "");

  // Also enrich citation count from Semantic Scholar / OpenAlex if available
  let citationCount: number | null = null;
  const s2 = await fetchJson(
    `https://api.semanticscholar.org/graph/v1/paper/ARXIV:${encodeURIComponent(
      cleanId
    )}?fields=citationCount,venue`
  );
  if (typeof s2?.citationCount === "number") citationCount = s2.citationCount;

  return {
    id: stableId("arxiv", cleanId),
    title,
    authors,
    year,
    publishedDate: published ? published.slice(0, 10) : null,
    venue: cats[0] ? `arXiv (${cats[0]})` : "arXiv Preprint",
    publicationType: "preprint",
    doi,
    arxivId: cleanId,
    url: `https://arxiv.org/abs/${arxivId}`,
    pdfUrl: `https://arxiv.org/pdf/${arxivId}.pdf`,
    abstract,
    citationCount,
    sources: citationCount !== null ? ["arXiv", "Semantic Scholar"] : ["arXiv"],
    category: "Direct Fetch",
    categorySlug: "direct-fetch",
    categoryColor: "#E4002B",
    categories: ["Direct Fetch"],
    categorySlugs: ["direct-fetch"],
    openAccess: true,
    isOpenAccessPdf: true,
    keyInsights: cats.slice(0, 4),
    sourceKind: "academic",
  };
}

function mapOpenAlexWork(item: any): PaperItem | null {
  if (!item?.title) return null;
  const doi = item.doi
    ? String(item.doi).replace(/^https?:\/\/(dx\.)?doi\.org\//i, "").trim()
    : null;
  const authorships = Array.isArray(item.authorships) ? item.authorships : [];
  const authors = authorships.map((a: any) => a?.author?.display_name).filter(Boolean);
  const affiliations = Array.from(
    new Set(
      authorships
        .flatMap((a: any) =>
          Array.isArray(a?.institutions) ? a.institutions.map((i: any) => i?.display_name) : []
        )
        .filter(Boolean) as string[]
    )
  ).slice(0, 6);
  const abstract = reconstructAbstract(item.abstract_inverted_index);
  const bestPdf = item.best_oa_location?.pdf_url || item.primary_location?.pdf_url || null;
  const oaUrl = item.open_access?.oa_url || null;
  const pdfUrl =
    typeof bestPdf === "string" && bestPdf.startsWith("http")
      ? bestPdf
      : typeof oaUrl === "string" && /\.pdf(\?|$)/i.test(oaUrl)
        ? oaUrl
        : null;
  const workKey = String(item.id || "").split("/").pop() || item.title;

  return {
    id: stableId("oa", workKey),
    title: stripTags(String(item.title)),
    authors,
    affiliations,
    year: typeof item.publication_year === "number" ? item.publication_year : null,
    publishedDate: item.publication_date || null,
    venue:
      item.primary_location?.source?.display_name ||
      item.best_oa_location?.source?.display_name ||
      "OpenAlex Work",
    publicationType: item.type || null,
    doi,
    arxivId: null,
    url: doi ? `https://doi.org/${doi}` : oaUrl || item.id || "",
    pdfUrl,
    abstract,
    citationCount: typeof item.cited_by_count === "number" ? item.cited_by_count : null,
    sources: ["OpenAlex"],
    category: "Direct Fetch",
    categorySlug: "direct-fetch",
    categoryColor: "#E4002B",
    categories: ["Direct Fetch"],
    categorySlugs: ["direct-fetch"],
    openAccess: Boolean(item.open_access?.is_oa),
    isOpenAccessPdf: Boolean(pdfUrl),
    keyInsights: Array.isArray(item.concepts)
      ? item.concepts.map((c: any) => c?.display_name).filter(Boolean).slice(0, 5)
      : [],
    sourceKind: "academic",
  };
}

async function resolveDoi(doi: string): Promise<PaperItem | null> {
  const mailto = process.env.OPENALEX_MAILTO || "paperbuckets@example.org";
  const [oaData, crData, upData] = await Promise.all([
    fetchJson(
      `https://api.openalex.org/works/https://doi.org/${encodeURIComponent(
        doi
      )}?mailto=${encodeURIComponent(mailto)}`
    ),
    fetchJson(
      `https://api.crossref.org/works/${encodeURIComponent(doi)}?mailto=${encodeURIComponent(mailto)}`
    ),
    fetchJson(
      `https://api.unpaywall.org/v2/${encodeURIComponent(doi)}?email=${encodeURIComponent(mailto)}`
    ),
  ]);

  let paper = oaData ? mapOpenAlexWork(oaData) : null;
  const cr = crData?.message;

  if (!paper && cr?.title?.[0]) {
    const authors = Array.isArray(cr.author)
      ? cr.author.map((a: any) => [a?.given, a?.family].filter(Boolean).join(" ").trim()).filter(Boolean)
      : [];
    const dateParts =
      cr.published?.["date-parts"]?.[0] ||
      cr["published-print"]?.["date-parts"]?.[0] ||
      cr.issued?.["date-parts"]?.[0];
    const pdfLink = Array.isArray(cr.link)
      ? cr.link.find((l: any) => l?.["content-type"] === "application/pdf")?.URL || null
      : null;

    paper = {
      id: stableId("doi", doi),
      title: stripTags(String(cr.title[0])),
      authors,
      year: Array.isArray(dateParts) && typeof dateParts[0] === "number" ? dateParts[0] : null,
      venue: (Array.isArray(cr["container-title"]) && cr["container-title"][0]) || cr.publisher || "Crossref",
      publicationType: cr.type || null,
      doi,
      arxivId: null,
      url: `https://doi.org/${doi}`,
      pdfUrl: pdfLink,
      abstract: cr.abstract ? stripTags(String(cr.abstract)) : "",
      citationCount: typeof cr["is-referenced-by-count"] === "number" ? cr["is-referenced-by-count"] : null,
      sources: ["Crossref"],
      category: "Direct Fetch",
      categorySlug: "direct-fetch",
      categoryColor: "#E4002B",
      categories: ["Direct Fetch"],
      categorySlugs: ["direct-fetch"],
      openAccess: Boolean(pdfLink),
      isOpenAccessPdf: Boolean(pdfLink),
      keyInsights: Array.isArray(cr.subject) ? cr.subject.slice(0, 5) : [],
      sourceKind: "academic",
    };
  }

  if (!paper) return null;

  // Enrich with Crossref abstract/source and Unpaywall open-access PDF
  if (cr) {
    if (!paper.sources.includes("Crossref")) paper.sources.push("Crossref");
    if (!paper.abstract && cr.abstract) paper.abstract = stripTags(String(cr.abstract));
  }
  const unpaywallPdf = upData?.best_oa_location?.url_for_pdf || null;
  if (typeof unpaywallPdf === "string" && unpaywallPdf.startsWith("http")) {
    paper.pdfUrl = paper.pdfUrl || unpaywallPdf;
    paper.openAccess = true;
    paper.isOpenAccessPdf = true;
    if (!paper.sources.includes("Unpaywall")) paper.sources.push("Unpaywall");
  }

  return paper;
}

async function resolvePmid(pmid: string): Promise<PaperItem | null> {
  const data = await fetchJson(
    `https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID:${encodeURIComponent(
      pmid
    )}%20AND%20SRC:MED&format=json&resultType=core`
  );
  const hit = data?.resultList?.result?.[0];
  if (!hit?.title) return null;

  const pmcid = hit.pmcid || null;
  const pdfUrl = pmcid
    ? `https://europepmc.org/backend/ptpmcrender.fcgi?accid=${encodeURIComponent(pmcid)}&blobtype=pdf`
    : null;
  const authors = hit.authorString
    ? String(hit.authorString).split(",").map((s) => s.trim()).filter(Boolean)
    : [];

  return {
    id: stableId("pmid", pmid),
    title: stripTags(String(hit.title)),
    authors,
    year: hit.pubYear ? parseInt(String(hit.pubYear), 10) : null,
    venue: hit.journalTitle || "PubMed / Europe PMC",
    publicationType: "journal-article",
    doi: hit.doi || null,
    arxivId: null,
    url: hit.doi ? `https://doi.org/${hit.doi}` : `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`,
    pdfUrl,
    abstract: hit.abstractText ? stripTags(String(hit.abstractText)) : "",
    citationCount: typeof hit.citedByCount === "number" ? hit.citedByCount : null,
    sources: ["Europe PMC"],
    category: "Direct Fetch",
    categorySlug: "direct-fetch",
    categoryColor: "#E4002B",
    categories: ["Direct Fetch"],
    categorySlugs: ["direct-fetch"],
    openAccess: Boolean(pdfUrl || hit.isOpenAccess === "Y"),
    isOpenAccessPdf: Boolean(pdfUrl),
    sourceKind: "academic",
  };
}

export async function fetchPaperDirectly(
  input: string
): Promise<{ paper: PaperItem | null; parsed: ParsedIdentifier; error?: string }> {
  const parsed = parsePaperIdentifier(input);

  if (parsed.kind === "arxiv") {
    const paper = await resolveArxiv(parsed.value);
    return paper
      ? { paper, parsed }
      : { paper: null, parsed, error: `Could not find arXiv paper ${parsed.value}.` };
  }

  if (parsed.kind === "doi") {
    const paper = await resolveDoi(parsed.value);
    return paper
      ? { paper, parsed }
      : { paper: null, parsed, error: `DOI ${parsed.value} was not found in OpenAlex or Crossref.` };
  }

  if (parsed.kind === "openalex") {
    const mailto = process.env.OPENALEX_MAILTO || "paperbuckets@example.org";
    const data = await fetchJson(
      `https://api.openalex.org/works/${parsed.value}?mailto=${encodeURIComponent(mailto)}`
    );
    const paper = data ? mapOpenAlexWork(data) : null;
    return paper
      ? { paper, parsed }
      : { paper: null, parsed, error: `OpenAlex work ${parsed.value} could not be loaded.` };
  }

  if (parsed.kind === "pmid") {
    const paper = await resolvePmid(parsed.value);
    return paper
      ? { paper, parsed }
      : { paper: null, parsed, error: `PubMed ID ${parsed.value} could not be loaded.` };
  }

  if (parsed.kind === "url") {
    const tempId = stableId("url", parsed.value);
    const inspected = await inspectPaperPage(tempId, parsed.value);
    if (!inspected.accessible && !inspected.detectedPdfUrl) {
      return {
        paper: null,
        parsed,
        error: inspected.note || "That webpage blocked automated inspection or timed out. Try entering its DOI or arXiv ID.",
      };
    }
    let host = "Web Source";
    try {
      host = new URL(parsed.value).hostname.replace(/^www\./, "");
    } catch {
      // ignore
    }
    return {
      parsed,
      paper: {
        id: tempId,
        title: inspected.pageTitle || parsed.value,
        authors: [],
        year: null,
        venue: host,
        doi: null,
        url: inspected.url,
        pdfUrl: inspected.detectedPdfUrl,
        abstract: inspected.metaDescription || "",
        citationCount: null,
        sources: ["Direct URL"],
        category: "Direct Fetch",
        categorySlug: "direct-fetch",
        categoryColor: "#E4002B",
        categories: ["Direct Fetch"],
        categorySlugs: ["direct-fetch"],
        openAccess: Boolean(inspected.detectedPdfUrl),
        isOpenAccessPdf: Boolean(inspected.detectedPdfUrl),
        sourceKind: "web",
      },
    };
  }

  return {
    paper: null,
    parsed,
    error: "Enter a valid DOI (e.g. 10.48550/arXiv.1706.03762), arXiv ID (1706.03762), OpenAlex ID (W2741809807), PubMed ID (PMID:34265844), or public URL.",
  };
}
