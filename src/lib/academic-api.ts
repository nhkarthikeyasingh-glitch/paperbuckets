import { PaperItem, ProviderStatus } from "./types";

const REQUEST_TIMEOUT_MS = 7500;

function reconstructAbstract(
  invertedIndex: Record<string, number[]> | null | undefined
): string {
  if (!invertedIndex || typeof invertedIndex !== "object") return "";
  const words: { word: string; pos: number }[] = [];
  for (const [word, positions] of Object.entries(invertedIndex)) {
    if (!Array.isArray(positions)) continue;
    for (const pos of positions) {
      words.push({ word, pos });
    }
  }
  words.sort((a, b) => a.pos - b.pos);
  return words.map((w) => w.word).join(" ").trim();
}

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

function cleanDoi(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const cleaned = raw
    .trim()
    .replace(/^https?:\/\/(dx\.)?doi\.org\//i, "")
    .replace(/^doi:\s*/i, "");
  return cleaned.length > 4 ? cleaned : null;
}

function normalizeTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 90);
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

function extractMentionedDatasets(text: string): string[] {
  const known = [
    "ImageNet",
    "COCO",
    "MS COCO",
    "MURA",
    "RSNA",
    "MNIST",
    "CIFAR-10",
    "CIFAR-100",
    "PhysioNet",
    "MIMIC-III",
    "MIMIC-IV",
    "KITTI",
    "Cityscapes",
    "Pascal VOC",
    "SQuAD",
    "GLUE",
    "OpenML-CC18",
    "CheXpert",
    "BraTS",
    "nuScenes",
    "Waymo Open",
    "LibriSpeech",
  ];
  const lower = text.toLowerCase();
  const found: string[] = [];
  for (const name of known) {
    const escaped = name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`\\b${escaped}\\b`, "i");
    if (re.test(lower)) {
      found.push(name);
    }
  }
  return Array.from(new Set(found));
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = REQUEST_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

interface ProviderResult {
  papers: PaperItem[];
  status: ProviderStatus;
}

// 1. OpenAlex Works API
async function fetchOpenAlex(query: string): Promise<ProviderResult> {
  const start = Date.now();
  try {
    const mailto = process.env.OPENALEX_MAILTO || "paperbuckets@example.org";
    const url = `https://api.openalex.org/works?search=${encodeURIComponent(
      query
    )}&per-page=18&mailto=${encodeURIComponent(mailto)}`;
    const res = await fetchWithTimeout(url, {
      headers: { "User-Agent": `PaperBuckets/2.0 (mailto:${mailto})` },
      next: { revalidate: 1800 },
    });
    const latencyMs = Date.now() - start;

    if (res.status === 429) {
      return {
        papers: [],
        status: { name: "OpenAlex", status: "rate_limited", count: 0, latencyMs, message: "Rate limited" },
      };
    }
    if (!res.ok) {
      return {
        papers: [],
        status: { name: "OpenAlex", status: "error", count: 0, latencyMs, message: `HTTP ${res.status}` },
      };
    }

    const data = await res.json();
    const results = Array.isArray(data?.results) ? data.results : [];

    const papers: PaperItem[] = results
      .filter((item: any) => item?.title)
      .map((item: any): PaperItem => {
        const doi = cleanDoi(item.doi);
        const title = stripTags(String(item.title));
        const authorships = Array.isArray(item.authorships) ? item.authorships : [];
        const authors = authorships
          .map((a: any) => a?.author?.display_name)
          .filter(Boolean) as string[];
        const affiliations = Array.from(
          new Set(
            authorships
              .flatMap((a: any) =>
                Array.isArray(a?.institutions) ? a.institutions.map((i: any) => i?.display_name) : []
              )
              .filter(Boolean) as string[]
          )
        ).slice(0, 5);
        const abstract = reconstructAbstract(item.abstract_inverted_index);
        const isOa = Boolean(item.open_access?.is_oa);
        const bestOaPdf = item.best_oa_location?.pdf_url || item.primary_location?.pdf_url || null;
        const oaUrl = item.open_access?.oa_url || null;
        const pdfUrl =
          typeof bestOaPdf === "string" && bestOaPdf.startsWith("http")
            ? bestOaPdf
            : typeof oaUrl === "string" && /\.pdf(\?|$)/i.test(oaUrl)
              ? oaUrl
              : null;
        const venue =
          item.primary_location?.source?.display_name ||
          item.best_oa_location?.source?.display_name ||
          "OpenAlex Indexed Work";
        const workKey = String(item.id || "").split("/").pop() || title;
        const primaryUrl = doi
          ? `https://doi.org/${doi}`
          : oaUrl || item.primary_location?.landing_page_url || item.id || "";
        const concepts = Array.isArray(item.concepts)
          ? item.concepts.map((c: any) => c?.display_name).filter(Boolean).slice(0, 5)
          : [];
        const mentioned = extractMentionedDatasets(`${title} ${abstract}`);

        return {
          id: stableId("oa", workKey),
          title,
          authors,
          affiliations,
          year: typeof item.publication_year === "number" ? item.publication_year : null,
          publishedDate: item.publication_date || null,
          venue,
          publicationType: item.type || null,
          doi,
          arxivId: null,
          url: primaryUrl,
          pdfUrl,
          abstract,
          citationCount: typeof item.cited_by_count === "number" ? item.cited_by_count : null,
          sources: ["OpenAlex"],
          category: "Unclassified",
          categorySlug: "other-unclassified",
          categoryColor: "#555852",
          categories: [],
          categorySlugs: [],
          openAccess: isOa,
          isOpenAccessPdf: Boolean(pdfUrl),
          keyInsights: concepts,
          associatedDatasets: mentioned.length > 0 ? mentioned : undefined,
          sourceKind: "academic",
        };
      });

    return {
      papers,
      status: { name: "OpenAlex", status: "ok", count: papers.length, latencyMs },
    };
  } catch (err: any) {
    return {
      papers: [],
      status: {
        name: "OpenAlex",
        status: err?.name === "AbortError" ? "timeout" : "error",
        count: 0,
        latencyMs: Date.now() - start,
        message: err?.name === "AbortError" ? "Timed out" : "Request failed",
      },
    };
  }
}

// 2. arXiv Export API
async function fetchArxiv(query: string): Promise<ProviderResult> {
  const start = Date.now();
  try {
    const cleanQ = query.replace(/["'()]/g, " ").trim();
    const url = `https://export.arxiv.org/api/query?search_query=all:${encodeURIComponent(
      cleanQ
    )}&start=0&max_results=14&sortBy=relevance`;
    const res = await fetchWithTimeout(url, { next: { revalidate: 1800 } });
    const latencyMs = Date.now() - start;

    if (res.status === 429) {
      return {
        papers: [],
        status: { name: "arXiv", status: "rate_limited", count: 0, latencyMs, message: "Rate limited" },
      };
    }
    if (!res.ok) {
      return {
        papers: [],
        status: { name: "arXiv", status: "error", count: 0, latencyMs, message: `HTTP ${res.status}` },
      };
    }

    const xml = await res.text();
    const entries = xml.split("<entry>").slice(1);
    const papers: PaperItem[] = [];

    for (const entry of entries) {
      const getTag = (tag: string) => {
        const m = entry.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i"));
        return m ? stripTags(m[1]) : "";
      };

      const title = getTag("title");
      if (!title) continue;

      const abstract = getTag("summary");
      const published = getTag("published");
      const year = published && /^\d{4}/.test(published) ? parseInt(published.slice(0, 4), 10) : null;
      const idUrl = getTag("id");
      const rawArxivId = idUrl.split("/abs/").pop()?.trim() || "";
      const baseArxivId = rawArxivId.replace(/v\d+$/, "");
      const pdfUrl = rawArxivId ? `https://arxiv.org/pdf/${rawArxivId}.pdf` : null;

      const authors: string[] = [];
      for (const m of entry.matchAll(/<author>[\s\S]*?<name>([\s\S]*?)<\/name>[\s\S]*?<\/author>/gi)) {
        const name = stripTags(m[1]);
        if (name) authors.push(name);
      }

      const doiMatch = entry.match(/<arxiv:doi[^>]*>([\s\S]*?)<\/arxiv:doi>/i);
      const doi = doiMatch ? cleanDoi(stripTags(doiMatch[1])) : null;
      const catMatches = Array.from(entry.matchAll(/<category[^>]*term=["']([^"']+)["']/gi)).map(
        (m) => m[1]
      );
      const mentioned = extractMentionedDatasets(`${title} ${abstract}`);

      papers.push({
        id: stableId("arxiv", baseArxivId || title),
        title,
        authors,
        year,
        publishedDate: published ? published.slice(0, 10) : null,
        venue: catMatches[0] ? `arXiv (${catMatches[0]})` : "arXiv Preprint",
        publicationType: "preprint",
        doi,
        arxivId: baseArxivId || null,
        url: idUrl || `https://arxiv.org/abs/${rawArxivId}`,
        pdfUrl,
        abstract,
        // NEVER fabricate citation counts — arXiv does not provide citation counts directly
        citationCount: null,
        sources: ["arXiv"],
        category: "Unclassified",
        categorySlug: "other-unclassified",
        categoryColor: "#555852",
        categories: [],
        categorySlugs: [],
        openAccess: true,
        isOpenAccessPdf: Boolean(pdfUrl),
        keyInsights: catMatches.slice(0, 4),
        associatedDatasets: mentioned.length > 0 ? mentioned : undefined,
        sourceKind: "academic",
      });
    }

    return {
      papers,
      status: { name: "arXiv", status: "ok", count: papers.length, latencyMs },
    };
  } catch (err: any) {
    return {
      papers: [],
      status: {
        name: "arXiv",
        status: err?.name === "AbortError" ? "timeout" : "error",
        count: 0,
        latencyMs: Date.now() - start,
        message: err?.name === "AbortError" ? "Timed out" : "Request failed",
      },
    };
  }
}

// 3. Semantic Scholar Graph API
async function fetchSemanticScholar(query: string): Promise<ProviderResult> {
  const start = Date.now();
  try {
    const headers: Record<string, string> = { "User-Agent": "PaperBuckets/2.0" };
    if (process.env.SEMANTIC_SCHOLAR_API_KEY) {
      headers["x-api-key"] = process.env.SEMANTIC_SCHOLAR_API_KEY;
    }

    const url = `https://api.semanticscholar.org/graph/v1/paper/search?query=${encodeURIComponent(
      query
    )}&limit=12&fields=title,authors,year,venue,abstract,citationCount,openAccessPdf,externalIds,url,fieldsOfStudy,publicationTypes`;
    const res = await fetchWithTimeout(url, { headers, next: { revalidate: 1800 } });
    const latencyMs = Date.now() - start;

    if (res.status === 429) {
      return {
        papers: [],
        status: {
          name: "Semantic Scholar",
          status: "rate_limited",
          count: 0,
          latencyMs,
          message: "Shared rate limit reached",
        },
      };
    }
    if (!res.ok) {
      return {
        papers: [],
        status: {
          name: "Semantic Scholar",
          status: "error",
          count: 0,
          latencyMs,
          message: `HTTP ${res.status}`,
        },
      };
    }

    const data = await res.json();
    const items = Array.isArray(data?.data) ? data.data : [];

    const papers: PaperItem[] = items
      .filter((item: any) => item?.title)
      .map((item: any): PaperItem => {
        const doi = cleanDoi(item.externalIds?.DOI);
        const arxivId = item.externalIds?.ArXiv || null;
        const pdfUrl =
          typeof item.openAccessPdf?.url === "string" && item.openAccessPdf.url.startsWith("http")
            ? item.openAccessPdf.url
            : arxivId
              ? `https://arxiv.org/pdf/${arxivId}.pdf`
              : null;
        const title = stripTags(String(item.title));
        const abstract = item.abstract ? stripTags(String(item.abstract)) : "";
        const authors = Array.isArray(item.authors)
          ? item.authors.map((a: any) => a?.name).filter(Boolean)
          : [];
        const fields = Array.isArray(item.fieldsOfStudy) ? item.fieldsOfStudy : [];
        const mentioned = extractMentionedDatasets(`${title} ${abstract}`);

        return {
          id: stableId("s2", item.paperId || title),
          title,
          authors,
          year: typeof item.year === "number" ? item.year : null,
          venue: item.venue || "Semantic Scholar",
          publicationType: Array.isArray(item.publicationTypes) ? item.publicationTypes[0] || null : null,
          doi,
          arxivId,
          url: item.url || (doi ? `https://doi.org/${doi}` : `https://www.semanticscholar.org/paper/${item.paperId}`),
          pdfUrl,
          abstract,
          citationCount: typeof item.citationCount === "number" ? item.citationCount : null,
          sources: ["Semantic Scholar"],
          category: "Unclassified",
          categorySlug: "other-unclassified",
          categoryColor: "#555852",
          categories: [],
          categorySlugs: [],
          openAccess: Boolean(pdfUrl),
          isOpenAccessPdf: Boolean(pdfUrl),
          keyInsights: fields.slice(0, 4),
          associatedDatasets: mentioned.length > 0 ? mentioned : undefined,
          sourceKind: "academic",
        };
      });

    return {
      papers,
      status: { name: "Semantic Scholar", status: "ok", count: papers.length, latencyMs },
    };
  } catch (err: any) {
    return {
      papers: [],
      status: {
        name: "Semantic Scholar",
        status: err?.name === "AbortError" ? "timeout" : "error",
        count: 0,
        latencyMs: Date.now() - start,
        message: err?.name === "AbortError" ? "Timed out" : "Request failed",
      },
    };
  }
}

// 4. Crossref Works API (REAL live integration!)
async function fetchCrossref(query: string): Promise<ProviderResult> {
  const start = Date.now();
  try {
    const mailto = process.env.OPENALEX_MAILTO || "paperbuckets@example.org";
    const select =
      "DOI,title,author,published,published-print,published-online,issued,container-title,publisher,abstract,is-referenced-by-count,URL,link,subject,type";
    const url = `https://api.crossref.org/works?query.bibliographic=${encodeURIComponent(
      query
    )}&rows=10&select=${select}&mailto=${encodeURIComponent(mailto)}`;
    const res = await fetchWithTimeout(
      url,
      {
        headers: { "User-Agent": `PaperBuckets/2.0 (mailto:${mailto})` },
        next: { revalidate: 1800 },
      },
      12000
    );
    const latencyMs = Date.now() - start;

    if (res.status === 429) {
      return {
        papers: [],
        status: { name: "Crossref", status: "rate_limited", count: 0, latencyMs, message: "Rate limited" },
      };
    }
    if (!res.ok) {
      return {
        papers: [],
        status: { name: "Crossref", status: "error", count: 0, latencyMs, message: `HTTP ${res.status}` },
      };
    }

    const data = await res.json();
    const items = Array.isArray(data?.message?.items) ? data.message.items : [];

    const papers: PaperItem[] = items
      .filter((item: any) => Array.isArray(item?.title) && item.title[0])
      .map((item: any): PaperItem => {
        const title = stripTags(String(item.title[0]));
        const doi = cleanDoi(item.DOI);
        const authors = Array.isArray(item.author)
          ? item.author
              .map((a: any) => [a?.given, a?.family].filter(Boolean).join(" ").trim())
              .filter(Boolean)
          : [];
        const affiliations = Array.from(
          new Set(
            (Array.isArray(item.author) ? item.author : [])
              .flatMap((a: any) =>
                Array.isArray(a?.affiliation) ? a.affiliation.map((af: any) => af?.name) : []
              )
              .filter(Boolean) as string[]
          )
        ).slice(0, 5);
        const dateParts =
          item.published?.["date-parts"]?.[0] ||
          item["published-print"]?.["date-parts"]?.[0] ||
          item["published-online"]?.["date-parts"]?.[0] ||
          item.issued?.["date-parts"]?.[0];
        const year = Array.isArray(dateParts) && typeof dateParts[0] === "number" ? dateParts[0] : null;
        const venue =
          (Array.isArray(item["container-title"]) && item["container-title"][0]) ||
          item.publisher ||
          "Crossref Registered Work";
        const abstract = item.abstract ? stripTags(String(item.abstract)) : "";
        const pdfLink = Array.isArray(item.link)
          ? item.link.find((l: any) => l?.["content-type"] === "application/pdf")?.URL || null
          : null;
        const mentioned = extractMentionedDatasets(`${title} ${abstract}`);

        return {
          id: stableId("cr", doi || title),
          title,
          authors,
          affiliations,
          year,
          venue,
          publicationType: item.type || null,
          doi,
          arxivId: null,
          url: doi ? `https://doi.org/${doi}` : item.URL || "",
          pdfUrl: pdfLink,
          abstract,
          citationCount:
            typeof item["is-referenced-by-count"] === "number"
              ? item["is-referenced-by-count"]
              : null,
          sources: ["Crossref"],
          category: "Unclassified",
          categorySlug: "other-unclassified",
          categoryColor: "#555852",
          categories: [],
          categorySlugs: [],
          openAccess: Boolean(pdfLink),
          isOpenAccessPdf: Boolean(pdfLink),
          keyInsights: Array.isArray(item.subject) ? item.subject.slice(0, 4) : [],
          associatedDatasets: mentioned.length > 0 ? mentioned : undefined,
          sourceKind: "academic",
        };
      });

    return {
      papers,
      status: { name: "Crossref", status: "ok", count: papers.length, latencyMs },
    };
  } catch (err: any) {
    return {
      papers: [],
      status: {
        name: "Crossref",
        status: err?.name === "AbortError" ? "timeout" : "error",
        count: 0,
        latencyMs: Date.now() - start,
        message: err?.name === "AbortError" ? "Timed out" : "Request failed",
      },
    };
  }
}

// 5. Europe PMC API (free public, strong biomedical/life-science OA PDF coverage)
async function fetchEuropePmc(query: string): Promise<ProviderResult> {
  const start = Date.now();
  try {
    const url = `https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent(
      query
    )}&format=json&pageSize=10&resultType=core`;
    const res = await fetchWithTimeout(url, { next: { revalidate: 1800 } }, 7500);
    const latencyMs = Date.now() - start;
    if (!res.ok) {
      return {
        papers: [],
        status: { name: "Europe PMC", status: "error", count: 0, latencyMs, message: `HTTP ${res.status}` },
      };
    }
    const data = await res.json();
    const results = Array.isArray(data?.resultList?.result) ? data.resultList.result : [];
    const papers: PaperItem[] = results
      .filter((item: any) => item?.title)
      .map((item: any): PaperItem => {
        const title = stripTags(String(item.title));
        const doi = cleanDoi(item.doi);
        const pmcid = item.pmcid || null;
        const pdfUrl = pmcid
          ? `https://europepmc.org/backend/ptpmcrender.fcgi?accid=${encodeURIComponent(pmcid)}&blobtype=pdf`
          : null;
        const authors = item.authorString
          ? String(item.authorString).split(",").map((s) => s.trim()).filter(Boolean)
          : [];
        const abstract = item.abstractText ? stripTags(String(item.abstractText)) : "";
        const mentioned = extractMentionedDatasets(`${title} ${abstract}`);
        return {
          id: stableId("epmc", item.id || doi || title),
          title,
          authors,
          year: item.pubYear ? parseInt(String(item.pubYear), 10) : null,
          venue: item.journalTitle || "Europe PMC",
          publicationType: "journal-article",
          doi,
          arxivId: null,
          url: doi
            ? `https://doi.org/${doi}`
            : item.pmid
              ? `https://pubmed.ncbi.nlm.nih.gov/${item.pmid}/`
              : `https://europepmc.org/article/MED/${item.id}`,
          pdfUrl,
          abstract,
          citationCount: typeof item.citedByCount === "number" ? item.citedByCount : null,
          sources: ["Europe PMC"],
          category: "Unclassified",
          categorySlug: "other-unclassified",
          categoryColor: "#52525B",
          categories: [],
          categorySlugs: [],
          openAccess: Boolean(pdfUrl || item.isOpenAccess === "Y"),
          isOpenAccessPdf: Boolean(pdfUrl),
          associatedDatasets: mentioned.length > 0 ? mentioned : undefined,
          sourceKind: "academic",
        };
      });
    return {
      papers,
      status: { name: "Europe PMC", status: "ok", count: papers.length, latencyMs },
    };
  } catch (err: any) {
    return {
      papers: [],
      status: {
        name: "Europe PMC",
        status: err?.name === "AbortError" ? "timeout" : "error",
        count: 0,
        latencyMs: Date.now() - start,
        message: err?.name === "AbortError" ? "Timed out" : "Request failed",
      },
    };
  }
}

// 6. DOAJ (Directory of Open Access Journals — free public API, zero key)
async function fetchDoaj(query: string): Promise<ProviderResult> {
  const start = Date.now();
  try {
    const url = `https://doaj.org/api/search/articles/${encodeURIComponent(query)}?pageSize=8`;
    const res = await fetchWithTimeout(url, { next: { revalidate: 1800 } }, 7500);
    const latencyMs = Date.now() - start;
    if (!res.ok) {
      return {
        papers: [],
        status: { name: "DOAJ", status: "error", count: 0, latencyMs, message: `HTTP ${res.status}` },
      };
    }
    const data = await res.json();
    const results = Array.isArray(data?.results) ? data.results : [];
    const papers: PaperItem[] = results
      .filter((r: any) => r?.bibjson?.title)
      .map((r: any): PaperItem => {
        const b = r.bibjson;
        const title = stripTags(String(b.title));
        const doiObj = Array.isArray(b.identifier)
          ? b.identifier.find((id: any) => id?.type?.toLowerCase() === "doi")
          : null;
        const doi = cleanDoi(doiObj?.id);
        const fulltext = Array.isArray(b.link)
          ? b.link.find((l: any) => l?.type === "fulltext")?.url || null
          : null;
        const pdfUrl =
          typeof fulltext === "string" && /\.pdf(\?|$)/i.test(fulltext) ? fulltext : null;
        const authors = Array.isArray(b.author)
          ? b.author.map((a: any) => a?.name).filter(Boolean)
          : [];
        const abstract = b.abstract ? stripTags(String(b.abstract)) : "";
        const year = b.year ? parseInt(String(b.year), 10) : null;
        const mentioned = extractMentionedDatasets(`${title} ${abstract}`);
        return {
          id: stableId("doaj", r.id || doi || title),
          title,
          authors,
          year: year && Number.isFinite(year) ? year : null,
          venue: b.journal?.title || "DOAJ Open-Access Journal",
          publicationType: "journal-article",
          doi,
          arxivId: null,
          url: doi ? `https://doi.org/${doi}` : fulltext || `https://doaj.org/article/${r.id}`,
          pdfUrl,
          abstract,
          citationCount: null,
          sources: ["DOAJ"],
          category: "Unclassified",
          categorySlug: "other-unclassified",
          categoryColor: "#52525B",
          categories: [],
          categorySlugs: [],
          openAccess: true,
          isOpenAccessPdf: Boolean(pdfUrl),
          keyInsights: Array.isArray(b.keywords) ? b.keywords.slice(0, 4) : [],
          associatedDatasets: mentioned.length > 0 ? mentioned : undefined,
          sourceKind: "academic",
        };
      });
    return {
      papers,
      status: { name: "DOAJ", status: "ok", count: papers.length, latencyMs },
    };
  } catch (err: any) {
    return {
      papers: [],
      status: {
        name: "DOAJ",
        status: err?.name === "AbortError" ? "timeout" : "error",
        count: 0,
        latencyMs: Date.now() - start,
        message: err?.name === "AbortError" ? "Timed out" : "Request failed",
      },
    };
  }
}

// 7. Optional Web Discovery (Tavily or Brave Search API if env keys are set)
async function fetchWebDiscovery(query: string): Promise<ProviderResult> {
  const start = Date.now();
  const tavilyKey = process.env.TAVILY_API_KEY;
  const braveKey = process.env.BRAVE_SEARCH_API_KEY;

  if (!tavilyKey && !braveKey) {
    return {
      papers: [],
      status: {
        name: "Web Discovery",
        status: "unconfigured",
        count: 0,
        latencyMs: 0,
        message: "Optional API key not set (TAVILY_API_KEY / BRAVE_SEARCH_API_KEY)",
      },
    };
  }

  try {
    if (tavilyKey) {
      const res = await fetchWithTimeout("https://api.tavily.com/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          api_key: tavilyKey,
          query: `${query} research paper university report pdf`,
          search_depth: "basic",
          max_results: 6,
        }),
      });
      const latencyMs = Date.now() - start;
      if (!res.ok) {
        return {
          papers: [],
          status: { name: "Web Discovery", status: "error", count: 0, latencyMs, message: `Tavily HTTP ${res.status}` },
        };
      }
      const data = await res.json();
      const results = Array.isArray(data?.results) ? data.results : [];
      const papers: PaperItem[] = results
        .filter((r: any) => r?.url && r?.title)
        .map((r: any): PaperItem => {
          let host = "Web Source";
          try {
            host = new URL(r.url).hostname.replace(/^www\./, "");
          } catch {
            // keep default
          }
          const isPdf = /\.pdf(\?|$)/i.test(r.url);
          return {
            id: stableId("web", r.url),
            title: stripTags(String(r.title)),
            authors: [],
            year: null,
            venue: host,
            doi: null,
            url: r.url,
            pdfUrl: isPdf ? r.url : null,
            abstract: stripTags(String(r.content || "")),
            citationCount: null,
            sources: ["Web Discovery"],
            category: "Web Resource",
            categorySlug: "web-resource",
            categoryColor: "#274C77",
            categories: [],
            categorySlugs: [],
            openAccess: isPdf,
            isOpenAccessPdf: isPdf,
            sourceKind: "web",
          };
        });
      return {
        papers,
        status: { name: "Web Discovery", status: "ok", count: papers.length, latencyMs, message: "via Tavily" },
      };
    }

    // Brave Search API
    const url = `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(
      `${query} academic research paper`
    )}&count=6`;
    const res = await fetchWithTimeout(url, {
      headers: {
        Accept: "application/json",
        "X-Subscription-Token": braveKey!,
      },
    });
    const latencyMs = Date.now() - start;
    if (!res.ok) {
      return {
        papers: [],
        status: { name: "Web Discovery", status: "error", count: 0, latencyMs, message: `Brave HTTP ${res.status}` },
      };
    }
    const data = await res.json();
    const results = Array.isArray(data?.web?.results) ? data.web.results : [];
    const papers: PaperItem[] = results
      .filter((r: any) => r?.url && r?.title)
      .map((r: any): PaperItem => {
        let host = "Web Source";
        try {
          host = new URL(r.url).hostname.replace(/^www\./, "");
        } catch {
          // keep default
        }
        const isPdf = /\.pdf(\?|$)/i.test(r.url);
        return {
          id: stableId("web", r.url),
          title: stripTags(String(r.title)),
          authors: [],
          year: null,
          venue: host,
          doi: null,
          url: r.url,
          pdfUrl: isPdf ? r.url : null,
          abstract: stripTags(String(r.description || "")),
          citationCount: null,
          sources: ["Web Discovery"],
          category: "Web Resource",
          categorySlug: "web-resource",
          categoryColor: "#274C77",
          categories: [],
          categorySlugs: [],
          openAccess: isPdf,
          isOpenAccessPdf: isPdf,
          sourceKind: "web",
        };
      });
    return {
      papers,
      status: { name: "Web Discovery", status: "ok", count: papers.length, latencyMs, message: "via Brave" },
    };
  } catch (err: any) {
    return {
      papers: [],
      status: {
        name: "Web Discovery",
        status: err?.name === "AbortError" ? "timeout" : "error",
        count: 0,
        latencyMs: Date.now() - start,
        message: "Request failed",
      },
    };
  }
}

function mergePaperInto(existing: PaperItem, incoming: PaperItem) {
  for (const s of incoming.sources) {
    if (!existing.sources.includes(s)) existing.sources.push(s);
  }
  if (incoming.abstract.length > existing.abstract.length) {
    existing.abstract = incoming.abstract;
  }
  if (!existing.doi && incoming.doi) existing.doi = incoming.doi;
  if (!existing.arxivId && incoming.arxivId) existing.arxivId = incoming.arxivId;
  if (!existing.year && incoming.year) existing.year = incoming.year;
  if (!existing.pdfUrl && incoming.pdfUrl) {
    existing.pdfUrl = incoming.pdfUrl;
    existing.openAccess = true;
    existing.isOpenAccessPdf = true;
  }
  if (
    incoming.citationCount !== null &&
    (existing.citationCount === null || incoming.citationCount > existing.citationCount)
  ) {
    existing.citationCount = incoming.citationCount;
  }
  if (incoming.authors.length > existing.authors.length) {
    existing.authors = incoming.authors;
  }
  if (incoming.affiliations?.length) {
    existing.affiliations = Array.from(
      new Set([...(existing.affiliations || []), ...incoming.affiliations])
    ).slice(0, 6);
  }
  if (incoming.keyInsights?.length) {
    existing.keyInsights = Array.from(
      new Set([...(existing.keyInsights || []), ...incoming.keyInsights])
    ).slice(0, 6);
  }
  if (incoming.associatedDatasets?.length) {
    existing.associatedDatasets = Array.from(
      new Set([...(existing.associatedDatasets || []), ...incoming.associatedDatasets])
    );
  }
}

export async function searchAcademicPapers(query: string): Promise<{
  papers: PaperItem[];
  totalFound: number;
  duplicatesRemoved: number;
  googleScholarUrl: string;
  sourcesQueried: string[];
  providerStatuses: ProviderStatus[];
}> {
  const cleanQuery = query.trim();
  const googleScholarUrl = `https://scholar.google.com/scholar?q=${encodeURIComponent(cleanQuery)}`;

  if (!cleanQuery) {
    return {
      papers: [],
      totalFound: 0,
      duplicatesRemoved: 0,
      googleScholarUrl,
      sourcesQueried: [],
      providerStatuses: [],
    };
  }

  const settled = await Promise.allSettled([
    fetchOpenAlex(cleanQuery),
    fetchArxiv(cleanQuery),
    fetchSemanticScholar(cleanQuery),
    fetchCrossref(cleanQuery),
    fetchEuropePmc(cleanQuery),
    fetchDoaj(cleanQuery),
    fetchWebDiscovery(cleanQuery),
  ]);

  const rawList: PaperItem[] = [];
  const providerStatuses: ProviderStatus[] = [];
  for (const res of settled) {
    if (res.status === "fulfilled") {
      rawList.push(...res.value.papers);
      providerStatuses.push(res.value.status);
    }
  }

  // Deduplicate by DOI -> arXiv ID -> normalized title
  const byDoi = new Map<string, PaperItem>();
  const byArxiv = new Map<string, PaperItem>();
  const byTitle = new Map<string, PaperItem>();
  const uniquePapers: PaperItem[] = [];
  let duplicatesRemoved = 0;

  for (const paper of rawList) {
    const doiKey = paper.doi ? paper.doi.toLowerCase() : null;
    const arxivKey = paper.arxivId ? paper.arxivId.toLowerCase() : null;
    const titleKey = normalizeTitle(paper.title);

    const existing =
      (doiKey && byDoi.get(doiKey)) ||
      (arxivKey && byArxiv.get(arxivKey)) ||
      (titleKey.length > 12 && byTitle.get(titleKey)) ||
      null;

    if (existing) {
      mergePaperInto(existing, paper);
      duplicatesRemoved += 1;
      if (doiKey && !byDoi.has(doiKey)) byDoi.set(doiKey, existing);
      if (arxivKey && !byArxiv.has(arxivKey)) byArxiv.set(arxivKey, existing);
      if (titleKey.length > 12 && !byTitle.has(titleKey)) byTitle.set(titleKey, existing);
    } else {
      uniquePapers.push(paper);
      if (doiKey) byDoi.set(doiKey, paper);
      if (arxivKey) byArxiv.set(arxivKey, paper);
      if (titleKey.length > 12) byTitle.set(titleKey, paper);
    }
  }

  // Sort: academic first, then citations desc, then year desc
  uniquePapers.sort((a, b) => {
    if (a.sourceKind !== b.sourceKind) return a.sourceKind === "academic" ? -1 : 1;
    const ca = a.citationCount ?? -1;
    const cb = b.citationCount ?? -1;
    if (cb !== ca) return cb - ca;
    return (b.year ?? 0) - (a.year ?? 0);
  });

  const sourcesQueried = providerStatuses
    .filter((s) => s.status === "ok")
    .map((s) => s.name);

  return {
    papers: uniquePapers,
    totalFound: rawList.length,
    duplicatesRemoved,
    googleScholarUrl,
    sourcesQueried,
    providerStatuses,
  };
}
