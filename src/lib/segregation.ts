import { PaperItem, SubApproachBucket, ResearchInsights, TimelinePoint } from "./types";

const BUCKET_PALETTE = [
  "#E4002B", // Swiss red
  "#0A0A0A", // Carbon black
  "#002FA7", // Yves Klein cobalt
  "#15803D", // Forest green
  "#B45309", // Amber
  "#52525B", // Zinc graphite
];
const FALLBACK_COLOR = "#71717A";

function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)+/g, "") || "approach"
  );
}

const STOP_WORDS = new Set([
  "about", "above", "across", "after", "against", "algorithm", "algorithms", "also", "among",
  "analysis", "analyze", "approach", "approaches", "based", "between", "both", "case", "compared",
  "comparison", "current", "data", "demonstrate", "demonstrates", "design", "designed", "develop",
  "developed", "development", "different", "during", "effect", "effects", "effective", "efficiency",
  "efficient", "evaluate", "evaluated", "evaluation", "experimental", "experiments", "existing",
  "field", "findings", "first", "framework", "from", "further", "future", "have", "high", "higher",
  "however", "important", "improve", "improved", "improvement", "improvements", "including",
  "increase", "increased", "into", "investigate", "investigation", "large", "literature", "main",
  "many", "method", "methodologies", "methodology", "methods", "model", "models", "modeling",
  "more", "most", "multiple", "novel", "number", "often", "order", "other", "over", "paper",
  "papers", "performance", "possible", "potential", "present", "presented", "problem", "process",
  "proposed", "provide", "provides", "recent", "related", "research", "result", "results", "review",
  "several", "show", "shown", "shows", "significant", "since", "state", "study", "studies", "such",
  "system", "systems", "technique", "techniques", "than", "that", "their", "them", "then", "there",
  "these", "they", "this", "those", "through", "time", "toward", "towards", "under", "used",
  "using", "various", "very", "well", "were", "when", "where", "which", "while", "with", "within",
  "without", "work", "works", "years", "abstract", "index", "publication", "available", "source",
]);

interface MethodSignature {
  label: string;
  description: string;
  patterns: RegExp[];
  keywords: string[];
}

// General cross-domain technical family detectors (NOT hardcoded to a single topic —
// they only activate if >=2 retrieved papers actually match that method family!)
const METHOD_SIGNATURES: MethodSignature[] = [
  // Deep learning & CV architectures
  {
    label: "YOLO & Single-Stage Detectors",
    description: "Real-time one-stage object detectors (YOLO family, SSD, RetinaNet) optimized for speed-accuracy balance.",
    patterns: [/\byolo\w*/i, /\byolov\d+/i, /\bsingle[- ]stage\b/i, /\bone[- ]stage\b/i, /\bretinanet\b/i],
    keywords: ["yolo", "single-stage", "retinanet", "anchor-free", "real-time"],
  },
  {
    label: "CNN & Convolutional Backbones",
    description: "Convolutional feature extractors (ResNet, DenseNet, EfficientNet, U-Net, Faster R-CNN).",
    patterns: [/\bcnn\b/i, /\bconvolutional\b/i, /\bresnet\b/i, /\bdensenet\b/i, /\befficientnet\b/i, /\bfaster r-?cnn\b/i, /\bu-?net\b/i],
    keywords: ["cnn", "convolutional", "resnet", "densenet", "faster r-cnn", "u-net"],
  },
  {
    label: "Transformer & Attention Architectures",
    description: "Self-attention and vision/language transformer models (ViT, Swin, DETR, BERT, LLM).",
    patterns: [/\btransformers?\b/i, /\bvit\b/i, /\bswin\b/i, /\bdetr\b/i, /\bself[- ]attention\b/i, /\bbert\b/i, /\bllm\b/i],
    keywords: ["transformer", "attention", "vit", "swin", "detr", "bert"],
  },
  {
    label: "Hybrid & Ensemble Pipelines",
    description: "Multi-model fusion, hybrid physics/ML systems, or ensemble architectures combining distinct paradigms.",
    patterns: [/\bhybrid\b/i, /\bensemble\b/i, /\bfusion\b/i, /\bmulti[- ]modal\b/i, /\bcombined\b/i],
    keywords: ["hybrid", "ensemble", "fusion", "multimodal"],
  },
  {
    label: "Transfer Learning & Pretraining",
    description: "Leveraging pretrained representations, self-supervised learning, or few-shot domain adaptation.",
    patterns: [/\btransfer learning\b/i, /\bpre[- ]?trained\b/i, /\bfine[- ]?tun/i, /\bself[- ]supervised\b/i, /\bfew[- ]shot\b/i],
    keywords: ["transfer", "pretrained", "fine-tuning", "self-supervised", "few-shot"],
  },
  {
    label: "Reinforcement Learning & Optimal Control",
    description: "Sequential decision making, policy optimization, MPC, and closed-loop adaptive control.",
    patterns: [/\breinforcement learning\b/i, /\bdrl\b/i, /\bppo\b/i, /\bdqn\b/i, /\bmodel predictive control\b/i, /\bmpc\b/i],
    keywords: ["reinforcement", "policy", "mpc", "optimal control", "agent"],
  },
  // Energy, Thermal, Electrical & Mechanical approaches
  {
    label: "Liquid & Immersion Cooling",
    description: "Direct/indirect liquid cold plates, microchannels, nanofluids, or dielectric immersion cooling.",
    patterns: [/\bliquid cooling\b/i, /\bmicrochannel\b/i, /\bcold plate\b/i, /\bimmersion\b/i, /\bdielectric\b/i, /\bnanofluid\b/i],
    keywords: ["liquid", "microchannel", "cold plate", "immersion", "nanofluid"],
  },
  {
    label: "Phase Change Materials (PCM)",
    description: "Latent-heat thermal buffering using paraffin, graphite composites, or encapsulated PCMs.",
    patterns: [/\bpcm\b/i, /\bphase[- ]change\b/i, /\blatent heat\b/i, /\bparaffin\b/i],
    keywords: ["pcm", "phase change", "latent heat", "paraffin"],
  },
  {
    label: "Air & Passive Thermal Cooling",
    description: "Forced air ducts, heat sinks, fin geometry optimization, and passive ventilation.",
    patterns: [/\bair cooling\b/i, /\bforced convection\b/i, /\bheat sink\b/i, /\bairflow\b/i, /\bventilation\b/i],
    keywords: ["air", "convection", "airflow", "heat sink", "ventilation"],
  },
  {
    label: "Heat Pipes & Two-Phase Systems",
    description: "Heat pipes, vapor chambers, thermosiphons, and boiling/evaporative thermal spreaders.",
    patterns: [/\bheat pipe\b/i, /\bvapor chamber\b/i, /\bthermosiphon\b/i, /\btwo[- ]phase\b/i],
    keywords: ["heat pipe", "vapor chamber", "thermosiphon", "two-phase"],
  },
  {
    label: "Photovoltaics, MPPT & Energy Harvest",
    description: "Solar cell arrays, curved PV encapsulation, irradiance modeling, and MPPT power conditioning.",
    patterns: [/\bphotovoltaic\b/i, /\bmppt\b/i, /\bsolar cell\b/i, /\birradiance\b/i, /\bperovskite\b/i],
    keywords: ["photovoltaic", "mppt", "solar", "irradiance", "perovskite"],
  },
  {
    label: "Powertrain, Motors & Power Electronics",
    description: "Electric drives, BLDC/PMSM motors, inverters, GaN/SiC converters, and torque control.",
    patterns: [/\bpowertrain\b/i, /\bbldc\b/i, /\bpmsm\b/i, /\binverter\b/i, /\bconverter\b/i, /\bin[- ]wheel\b/i, /\belectric drive\b/i],
    keywords: ["motor", "inverter", "powertrain", "bldc", "converter"],
  },
  {
    label: "Aerodynamics, Chassis & Materials",
    description: "Drag reduction, CFD airflow modeling, carbon-fiber composites, and lightweight structures.",
    patterns: [/\baerodynamic\b/i, /\bcfd\b/i, /\bdrag\b/i, /\bchassis\b/i, /\bmonocoque\b/i, /\bcomposite\b/i, /\blightweight\b/i],
    keywords: ["aerodynamic", "cfd", "drag", "chassis", "composite"],
  },
  {
    label: "Inductive & Magnetic Coupling",
    description: "Resonant inductive power transfer, coil topologies, alignment tolerance, and compensation networks.",
    patterns: [/\binductive\b/i, /\bmagnetic resonan/i, /\bcoil\b/i, /\bwireless power\b/i, /\blcc\b/i, /\bmisalignment\b/i],
    keywords: ["inductive", "resonant", "coil", "wireless power", "misalignment"],
  },
  {
    label: "Optimization, Simulation & Numerical Models",
    description: "Finite element analysis, mathematical optimization, metaheuristics, and physics-based simulation.",
    patterns: [/\bfinite element\b/i, /\bfea\b/i, /\bsimulation\b/i, /\bgenetic algorithm\b/i, /\bparticle swarm\b/i, /\bpareto\b/i],
    keywords: ["simulation", "optimization", "finite element", "numerical"],
  },
  {
    label: "Reviews, Surveys & Benchmarking",
    description: "Literature reviews, comparative studies, taxonomy surveys, and benchmark evaluations.",
    patterns: [/\bsystematic review\b/i, /\bsurvey\b/i, /\bstate of the art\b/i, /\bmeta[- ]analysis\b/i, /\bcomprehensive review\b/i],
    keywords: ["review", "survey", "benchmark", "state-of-the-art"],
  },
];

// Optional AI clustering (Gemini / Groq) — lightweight prompt, returns JSON
async function tryAiClustering(
  query: string,
  papers: PaperItem[]
): Promise<{ buckets: SubApproachBucket[]; assignments: Map<number, string[]> } | null> {
  const geminiKey = process.env.GEMINI_API_KEY;
  const groqKey = process.env.GROQ_API_KEY;
  if ((!geminiKey && !groqKey) || papers.length < 4) return null;

  const compactList = papers.slice(0, 40).map((p, idx) => ({
    i: idx,
    t: p.title.slice(0, 120),
    a: p.abstract.slice(0, 220),
  }));

  const prompt = `Group these research papers about "${query}" into 4 to 6 distinct technical sub-approach buckets based ONLY on their actual titles and abstracts.
A paper may belong to 1 or 2 buckets if clearly relevant. Use "other-unclassified" only for papers that don't clearly fit.
Return ONLY valid JSON:
{
  "buckets": [{ "title": "Short Approach Name", "description": "1 concise sentence", "keywords": ["k1","k2"] }],
  "assignments": [{ "i": 0, "b": [0] }]
}
Papers: ${JSON.stringify(compactList)}`;

  try {
    let rawText = "";
    if (geminiKey) {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: "application/json", temperature: 0.2 },
          }),
          signal: AbortSignal.timeout(8000),
        }
      );
      if (res.ok) {
        const data = await res.json();
        rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
      }
    } else if (groqKey) {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${groqKey}`,
        },
        body: JSON.stringify({
          model: "llama-3.1-8b-instant",
          messages: [{ role: "user", content: prompt }],
          response_format: { type: "json_object" },
          temperature: 0.2,
        }),
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) {
        const data = await res.json();
        rawText = data?.choices?.[0]?.message?.content || "";
      }
    }

    if (!rawText) return null;
    const parsed = JSON.parse(rawText);
    if (!Array.isArray(parsed?.buckets) || parsed.buckets.length < 2) return null;

    const seenSlugs = new Set<string>();
    const buckets: SubApproachBucket[] = [];
    const indexToSlug = new Map<number, string>();

    parsed.buckets.forEach((b: any, idx: number) => {
      const title = String(b?.title || "").trim();
      if (!title) return;
      let slug = slugify(title);
      if (seenSlugs.has(slug)) slug = `${slug}-${idx}`;
      seenSlugs.add(slug);
      indexToSlug.set(idx, slug);
      buckets.push({
        id: slug,
        slug,
        title,
        description: String(b?.description || `Papers utilizing ${title}.`),
        color: BUCKET_PALETTE[idx % BUCKET_PALETTE.length],
        paperCount: 0,
        keywords: Array.isArray(b?.keywords) ? b.keywords.slice(0, 5).map(String) : [],
        method: "ai",
      });
    });

    if (buckets.length < 2) return null;

    const assignments = new Map<number, string[]>();
    if (Array.isArray(parsed?.assignments)) {
      for (const a of parsed.assignments) {
        const idx = Number(a?.i);
        if (!Number.isInteger(idx) || idx < 0 || idx >= papers.length) continue;
        const slugs = Array.isArray(a?.b)
          ? a.b
              .map((bi: number) => indexToSlug.get(Number(bi)))
              .filter((s: string | undefined): s is string => Boolean(s))
              .slice(0, 2)
          : [];
        if (slugs.length > 0) assignments.set(idx, slugs);
      }
    }

    return { buckets, assignments };
  } catch {
    return null;
  }
}

function buildInsights(papers: PaperItem[], buckets: SubApproachBucket[]): ResearchInsights {
  const yearMap = new Map<number, { count: number; citations: number }>();
  const termCounts = new Map<string, number>();
  let oaCount = 0;

  for (const p of papers) {
    if (p.openAccess) oaCount += 1;
    if (p.year && p.year >= 1980 && p.year <= new Date().getFullYear() + 1) {
      const entry = yearMap.get(p.year) || { count: 0, citations: 0 };
      entry.count += 1;
      entry.citations += p.citationCount || 0;
      yearMap.set(p.year, entry);
    }
    for (const k of p.keyInsights || []) {
      const clean = k.trim();
      if (clean.length >= 3 && clean.length <= 36) {
        termCounts.set(clean, (termCounts.get(clean) || 0) + 1);
      }
    }
  }

  const timeline: TimelinePoint[] = Array.from(yearMap.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([year, val]) => ({ year, count: val.count, citations: val.citations }));

  const years = timeline.map((t) => t.year);
  const yearSpan: [number, number] | null =
    years.length > 0 ? [years[0], years[years.length - 1]] : null;

  const topKeywords = Array.from(termCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([k]) => k);

  const nonFallback = buckets
    .filter((b) => !b.isFallback)
    .sort((a, b) => b.paperCount - a.paperCount);

  return {
    topKeywords,
    openAccessShare: papers.length > 0 ? Math.round((oaCount / papers.length) * 100) : 0,
    yearSpan,
    dominantApproach: nonFallback[0]?.title || null,
    timeline,
  };
}

function heuristicSegregate(
  query: string,
  papers: PaperItem[]
): { buckets: SubApproachBucket[]; categorizedPapers: PaperItem[] } {
  const queryTokens = new Set(
    (query.toLowerCase().match(/[a-z]{3,}/g) || []).filter((w) => !STOP_WORDS.has(w))
  );

  // 1. Score all cross-domain technical signatures against retrieved papers
  const paperTexts = papers.map((p) =>
    `${p.title} ${p.title} ${p.abstract} ${(p.keyInsights || []).join(" ")}`.toLowerCase()
  );

  const signatureHits: { sig: MethodSignature; matchingIndices: number[] }[] = [];
  for (const sig of METHOD_SIGNATURES) {
    const matchingIndices: number[] = [];
    paperTexts.forEach((txt, idx) => {
      if (sig.patterns.some((re) => re.test(txt))) {
        matchingIndices.push(idx);
      }
    });
    if (matchingIndices.length >= 2) {
      signatureHits.push({ sig, matchingIndices });
    }
  }

  // Pick up to 6 distinct, strongest method families
  signatureHits.sort((a, b) => b.matchingIndices.length - a.matchingIndices.length);
  const chosenBuckets: SubApproachBucket[] = [];
  const bucketMatches = new Map<string, Set<number>>();

  for (const hit of signatureHits.slice(0, 5)) {
    const slug = slugify(hit.sig.label);
    chosenBuckets.push({
      id: slug,
      slug,
      title: hit.sig.label,
      description: hit.sig.description,
      color: BUCKET_PALETTE[chosenBuckets.length % BUCKET_PALETTE.length],
      paperCount: 0,
      keywords: hit.sig.keywords,
      method: "heuristic",
    });
    bucketMatches.set(slug, new Set(hit.matchingIndices));
  }

  // 2. If fewer than 3 method buckets emerged, supplement with dynamic TF-based term clusters
  if (chosenBuckets.length < 3) {
    const df = new Map<string, Set<number>>();
    paperTexts.forEach((txt, idx) => {
      const words = new Set(txt.match(/[a-z]{5,}/g) || []);
      for (const w of words) {
        if (STOP_WORDS.has(w) || queryTokens.has(w)) continue;
        if (query.toLowerCase().includes(w)) continue;
        const set = df.get(w) || new Set<number>();
        set.add(idx);
        df.set(w, set);
      }
    });

    // Prefer discriminative terms appearing in 15%-65% of papers (not everywhere, not once)
    const minDf = Math.max(2, Math.floor(papers.length * 0.12));
    const maxDf = Math.max(3, Math.ceil(papers.length * 0.65));
    const candidates = Array.from(df.entries())
      .filter(([, set]) => set.size >= minDf && set.size <= maxDf)
      .sort((a, b) => b[1].size - a[1].size);

    const existingTitles = chosenBuckets.map((b) => b.title.toLowerCase());
    for (const [term, set] of candidates) {
      if (chosenBuckets.length >= 5) break;
      if (existingTitles.some((t) => t.includes(term) || term.includes(t))) continue;
      // Avoid near-duplicate buckets overlapping >80% with already picked terms
      const slug = slugify(`${term}-focus`);
      const cap = term.charAt(0).toUpperCase() + term.slice(1);
      chosenBuckets.push({
        id: slug,
        slug,
        title: `${cap} & Related Studies`,
        description: `Papers whose titles, abstracts, or concepts emphasize ${term}.`,
        color: BUCKET_PALETTE[chosenBuckets.length % BUCKET_PALETTE.length],
        paperCount: 0,
        keywords: [term],
        method: "heuristic",
      });
      existingTitles.push(term);
      bucketMatches.set(slug, set);
    }
  }

  // Always include an explicit Other / Unclassified fallback bucket
  const fallbackBucket: SubApproachBucket = {
    id: "other-unclassified",
    slug: "other-unclassified",
    title: "Other / Unclassified",
    description:
      "Works that span general topics or lack sufficient abstract metadata for confident method grouping.",
    color: FALLBACK_COLOR,
    paperCount: 0,
    keywords: [],
    isFallback: true,
    method: "heuristic",
  };

  const categorizedPapers: PaperItem[] = papers.map((paper, idx) => {
    const matched: SubApproachBucket[] = [];
    for (const bucket of chosenBuckets) {
      if (bucketMatches.get(bucket.slug)?.has(idx)) {
        matched.push(bucket);
      }
    }

    // Allow up to 2 buckets per paper (multi-bucket membership!)
    const assigned = matched.slice(0, 2);
    if (assigned.length === 0) {
      fallbackBucket.paperCount += 1;
      return {
        ...paper,
        category: fallbackBucket.title,
        categorySlug: fallbackBucket.slug,
        categoryColor: fallbackBucket.color,
        categories: [fallbackBucket.title],
        categorySlugs: [fallbackBucket.slug],
      };
    }

    for (const b of assigned) b.paperCount += 1;
    const primary = assigned[0];
    return {
      ...paper,
      category: primary.title,
      categorySlug: primary.slug,
      categoryColor: primary.color,
      categories: assigned.map((b) => b.title),
      categorySlugs: assigned.map((b) => b.slug),
    };
  });

  const finalBuckets = chosenBuckets.filter((b) => b.paperCount > 0);
  if (fallbackBucket.paperCount > 0) finalBuckets.push(fallbackBucket);

  return { buckets: finalBuckets, categorizedPapers };
}

export async function segregatePapers(
  query: string,
  papers: PaperItem[]
): Promise<{
  buckets: SubApproachBucket[];
  categorizedPapers: PaperItem[];
  method: "ai" | "heuristic";
  insights: ResearchInsights;
}> {
  if (papers.length === 0) {
    return {
      buckets: [],
      categorizedPapers: [],
      method: "heuristic",
      insights: { topKeywords: [], openAccessShare: 0, yearSpan: null, dominantApproach: null, timeline: [] },
    };
  }

  // Try optional AI clustering first when API keys exist
  const aiResult = await tryAiClustering(query, papers);
  if (aiResult) {
    const fallbackBucket: SubApproachBucket = {
      id: "other-unclassified",
      slug: "other-unclassified",
      title: "Other / Unclassified",
      description: "Papers not confidently assigned to a specific sub-approach.",
      color: FALLBACK_COLOR,
      paperCount: 0,
      keywords: [],
      isFallback: true,
      method: "ai",
    };
    const bySlug = new Map(aiResult.buckets.map((b) => [b.slug, b]));

    const categorizedPapers = papers.map((p, idx) => {
      const slugs = aiResult.assignments.get(idx) || [];
      const assigned = slugs
        .map((s) => bySlug.get(s))
        .filter((b): b is SubApproachBucket => Boolean(b));
      if (assigned.length === 0) {
        fallbackBucket.paperCount += 1;
        return {
          ...p,
          category: fallbackBucket.title,
          categorySlug: fallbackBucket.slug,
          categoryColor: fallbackBucket.color,
          categories: [fallbackBucket.title],
          categorySlugs: [fallbackBucket.slug],
        };
      }
      for (const b of assigned) b.paperCount += 1;
      return {
        ...p,
        category: assigned[0].title,
        categorySlug: assigned[0].slug,
        categoryColor: assigned[0].color,
        categories: assigned.map((b) => b.title),
        categorySlugs: assigned.map((b) => b.slug),
      };
    });

    const buckets = aiResult.buckets.filter((b) => b.paperCount > 0);
    if (fallbackBucket.paperCount > 0) buckets.push(fallbackBucket);
    return {
      buckets,
      categorizedPapers,
      method: "ai",
      insights: buildInsights(categorizedPapers, buckets),
    };
  }

  const { buckets, categorizedPapers } = heuristicSegregate(query, papers);
  return {
    buckets,
    categorizedPapers,
    method: "heuristic",
    insights: buildInsights(categorizedPapers, buckets),
  };
}
