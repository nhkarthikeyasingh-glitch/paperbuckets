import { getCachedPaperSummary, setCachedPaperSummary } from "./db";
import { DetailedPaperSummary } from "./types";

interface SummarizeInput {
  paperId: string;
  title: string;
  abstract: string;
  venue?: string;
  category?: string;
  pdfUrl?: string | null;
  forceRegenerate?: boolean;
}

const KNOWN_TOOLS = [
  "YOLO", "YOLOv5", "YOLOv8", "CNN", "ResNet", "DenseNet", "EfficientNet", "U-Net",
  "Transformer", "ViT", "Swin", "DETR", "BERT", "RoBERTa", "GPT", "LLaMA", "LSTM",
  "GRU", "GNN", "SVM", "Random Forest", "XGBoost", "LightGBM", "Kalman Filter",
  "Reinforcement Learning", "MPC", "PID", "Genetic Algorithm", "Particle Swarm",
  "MATLAB", "Simulink", "PyTorch", "TensorFlow", "ANSYS", "COMSOL", "OpenFOAM",
  "CFD", "Finite Element", "FEA", "Python", "GaN", "SiC", "MPPT", "BLDC", "PMSM",
  "PCM", "LiFePO4", "Lithium-ion", "BMS",
];

function extractGroundedSummary(
  paperId: string,
  title: string,
  abstract: string,
  venue?: string
): DetailedPaperSummary {
  const cleanAbs = (abstract || "").replace(/\s+/g, " ").trim();
  const hasRealAbstract = cleanAbs.length >= 60;
  const sentences = hasRealAbstract
    ? cleanAbs.split(/(?<=[.!?])\s+/).filter((s) => s.length > 18)
    : [];

  const used = new Set<string>();
  const pickSentence = (keywords: string[], fallback?: string): string => {
    const match = sentences.find(
      (s) => !used.has(s) && keywords.some((k) => s.toLowerCase().includes(k))
    );
    if (match) {
      used.add(match);
      return match.trim();
    }
    if (fallback) return fallback;
    const nextUnused = sentences.find((s) => !used.has(s));
    if (nextUnused) {
      used.add(nextUnused);
      return nextUnused.trim();
    }
    return "Not reported in the available abstract metadata. Open the original paper for complete details.";
  };

  const detectedTools = KNOWN_TOOLS.filter((tool) =>
    new RegExp(`\\b${tool.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(
      `${title} ${cleanAbs}`
    )
  );

  // Extract explicit numeric metrics mentioned in the abstract only — never invent numbers!
  const metricMatches = cleanAbs.match(
    /\b\d+(?:\.\d+)?\s*(?:%|°C|K|W|kW|MW|Wh|kWh|V|mV|A|mA|Hz|kHz|MHz|GHz|ms|s|FPS|km\/h|mAP|AUC|F1|dB|nm|mm|cm)\b/gi
  );
  const metricsNote =
    metricMatches && metricMatches.length > 0
      ? `Explicit figures mentioned in the abstract include: ${Array.from(new Set(metricMatches))
          .slice(0, 8)
          .join(", ")}.`
      : "No quantitative benchmark figures were explicitly stated in the abstract text.";

  const overview = hasRealAbstract
    ? sentences.slice(0, 2).join(" ")
    : `Only bibliographic metadata is available for "${title}". No abstract was returned by the source APIs, so a grounded full explanation cannot be extracted automatically.`;

  const background = hasRealAbstract
    ? pickSentence(
        ["in recent years", "widely", "critical", "growing", "increasing", "important", "context", "demand"],
        sentences[0]
      )
    : `Published in ${venue || "an indexed venue"}. Full context requires opening the original source.`;

  const problem = hasRealAbstract
    ? pickSentence(
        ["however", "challenge", "problem", "difficult", "limited", "lack", "bottleneck", "drawback", "suffer", "despite", "gap", "costly"],
        "The abstract does not isolate a separate problem sentence beyond the context above."
      )
    : "Not available without the paper abstract or full text.";

  const objectives = hasRealAbstract
    ? pickSentence(
        ["this paper", "in this study", "we aim", "objective", "purpose", "goal", "we investigate", "this work", "we explore"],
        `Investigates the topic described in "${title}".`
      )
    : `Listed title indicates focus on: ${title}.`;

  const existingMethods = hasRealAbstract
    ? pickSentence(
        ["conventional", "traditional", "existing", "prior", "previous", "classical", "typically", "state-of-the-art"],
        "Specific prior baseline methods are not detailed in the retrieved abstract excerpt."
      )
    : "Not specified in metadata.";

  const workflow = hasRealAbstract
    ? pickSentence(
        ["propose", "present", "develop", "introduce", "method", "framework", "architecture", "algorithm", "model", "approach", "experiment"],
        "Detailed step-by-step methodology is available in the original publication."
      )
    : "Not specified in metadata.";

  const results = hasRealAbstract
    ? `${pickSentence(
        ["result", "show", "demonstrat", "achiev", "improv", "outperform", "yield", "reduc", "increas", "accura", "found", "conclud"],
        sentences[sentences.length - 1]
      )} ${metricsNote}`
    : "Quantitative results are not available because no abstract or full text was indexed.";

  return {
    paperId,
    sourceType: "abstract",
    engine: "extractive",
    overview,
    background,
    problem,
    objectives,
    existingMethods,
    methodology: {
      inputData: hasRealAbstract
        ? "Refer to the original paper for full input specifications and data schema."
        : "Not available from metadata alone.",
      preprocessing:
        /preprocess|normaliz|augment|filter|clean|segment|tokeniz/i.test(cleanAbs)
          ? "The abstract references preprocessing, filtering, or augmentation steps; inspect the original paper for exact parameters."
          : "Preprocessing details are not explicitly described in the abstract.",
      algorithms:
        detectedTools.length > 0
          ? detectedTools.join(", ")
          : "No specific named algorithms/frameworks detected in the abstract text.",
      workflow,
      output:
        "Outputs correspond to the objectives above. Open the full paper for exact deliverables and equations.",
    },
    architecture:
      /architecture|layer|pipeline|module|block|stage|network|topology|circuit/i.test(cleanAbs)
        ? "Structural or architectural components are referenced in the abstract; view the original PDF/publisher page for block diagrams and schematics."
        : "No system architecture diagram or breakdown is available in the abstract alone.",
    toolsAndTech:
      detectedTools.length > 0
        ? detectedTools
        : ["Not explicitly named in abstract"],
    datasetAndSetup:
      /dataset|corpus|benchmark|cohort|sample|trial|experiment|testbed|wind tunnel|simulation/i.test(
        cleanAbs
      )
        ? "Experimental or dataset evaluation is referenced in the abstract. Check the original publication for exact split ratios, hardware, and conditions."
        : "Dataset and experimental setup details are not reported in the available abstract.",
    resultsAndFindings: results,
    comparisonWithExisting:
      /outperform|compar|baseline|versus|better than|superior|lower than|higher than/i.test(cleanAbs)
        ? pickSentence(["outperform", "compar", "baseline", "versus", "better", "superior"])
        : "Direct benchmark comparisons against prior baselines are not reported in the abstract.",
    advantages: hasRealAbstract
      ? [
          "Grounded strictly in the indexed abstract — zero fabricated claims.",
          ...(detectedTools.length > 0
            ? [`Leverages recognizable domain techniques: ${detectedTools.slice(0, 4).join(", ")}.`]
            : []),
          ...(metricMatches && metricMatches.length > 0
            ? ["Includes explicitly reported quantitative indicators from the authors' abstract."]
            : []),
        ]
      : ["Bibliographic metadata is verified, but abstract/full-text is required for deeper analysis."],
    limitations: [
      "This explanation is generated strictly from the retrieved abstract/metadata using PaperBuckets' zero-cost extractive engine (no AI API key configured).",
      "For proofs, full ablation tables, hyperparameters, and author-stated limitations, consult the original paper or open-access PDF.",
    ],
    futureScope:
      /future|further|remain|open|next step|promising|potential/i.test(cleanAbs)
        ? pickSentence(["future", "further", "remain", "promising"])
        : "Future work directions are not stated in the abstract; check the paper's conclusion section.",
    finalTakeaway: hasRealAbstract
      ? `${title} — ${overview}`
      : `Open the original paper link to inspect the complete text and results of "${title}".`,
    generatedAt: Date.now(),
    cached: false,
  };
}

export async function getOrGenerateDetailedSummary(
  input: SummarizeInput
): Promise<DetailedPaperSummary> {
  const { paperId, title, abstract, venue, forceRegenerate } = input;

  if (!forceRegenerate) {
    const cached = getCachedPaperSummary(paperId);
    if (cached?.raw_summary) {
      try {
        const parsed = JSON.parse(cached.raw_summary) as DetailedPaperSummary;
        if (parsed.overview && parsed.methodology) {
          return { ...parsed, paperId, cached: true };
        }
      } catch {
        // regenerate cleanly
      }
    }
  }

  const geminiKey = process.env.GEMINI_API_KEY;
  const groqKey = process.env.GROQ_API_KEY;
  const cleanAbs = (abstract || "").trim();

  if ((geminiKey || groqKey) && cleanAbs.length >= 80) {
    const prompt = `You are a careful scientific research assistant. Explain this paper in clear, simple English using ONLY facts supported by the provided title and abstract.
CRITICAL HONESTY RULE: If a detail (e.g. exact dataset size, hyperparameters, architecture layers, or limitations) is NOT stated in the abstract, explicitly write "Not stated in the available abstract." Never invent numbers, metrics, datasets, or experimental setups.

Title: ${title}
Venue: ${venue || "Unknown"}
Abstract: ${cleanAbs}

Return ONLY valid JSON with these exact keys:
{
  "overview": "Concise 2-3 sentence summary.",
  "background": "Topic importance and context.",
  "problem": "Exact problem tackled.",
  "objectives": "Main goals stated.",
  "existingMethods": "Prior methods mentioned (or state not specified).",
  "methodology": {
    "inputData": "...",
    "preprocessing": "...",
    "algorithms": "...",
    "workflow": "Step-by-step explanation of the approach.",
    "output": "..."
  },
  "architecture": "Components and interactions if described, else state not specified in abstract.",
  "toolsAndTech": ["list only tools/models mentioned"],
  "datasetAndSetup": "Only what is stated in the abstract.",
  "resultsAndFindings": "Exact reported numbers/findings only.",
  "comparisonWithExisting": "Only supported comparisons.",
  "advantages": ["supported advantages"],
  "limitations": ["stated limitations + note this is abstract-only"],
  "futureScope": "Stated future directions or not specified.",
  "finalTakeaway": "Clear plain-English takeaway of what this paper contributes."
}`;

    try {
      let rawText = "";
      let engine: "gemini" | "groq" = "gemini";

      if (geminiKey) {
        engine = "gemini";
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { responseMimeType: "application/json", temperature: 0.15 },
            }),
            signal: AbortSignal.timeout(12000),
          }
        );
        if (res.ok) {
          const data = await res.json();
          rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
        }
      } else if (groqKey) {
        engine = "groq";
        const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${groqKey}`,
          },
          body: JSON.stringify({
            model: "llama-3.3-70b-versatile",
            messages: [{ role: "user", content: prompt }],
            response_format: { type: "json_object" },
            temperature: 0.15,
          }),
          signal: AbortSignal.timeout(12000),
        });
        if (res.ok) {
          const data = await res.json();
          rawText = data?.choices?.[0]?.message?.content || "";
        }
      }

      if (rawText) {
        const parsed = JSON.parse(rawText);
        if (parsed.problem && parsed.methodology && parsed.finalTakeaway) {
          const summary: DetailedPaperSummary = {
            paperId,
            sourceType: "abstract",
            engine,
            overview: String(parsed.overview || ""),
            background: String(parsed.background || ""),
            problem: String(parsed.problem || ""),
            objectives: String(parsed.objectives || ""),
            existingMethods: String(parsed.existingMethods || ""),
            methodology: {
              inputData: String(parsed.methodology?.inputData || "Not stated in abstract."),
              preprocessing: String(parsed.methodology?.preprocessing || "Not stated in abstract."),
              algorithms: String(parsed.methodology?.algorithms || "Not stated in abstract."),
              workflow: String(parsed.methodology?.workflow || "Not stated in abstract."),
              output: String(parsed.methodology?.output || "Not stated in abstract."),
            },
            architecture: String(parsed.architecture || "Not stated in abstract."),
            toolsAndTech: Array.isArray(parsed.toolsAndTech) ? parsed.toolsAndTech.map(String) : [],
            datasetAndSetup: String(parsed.datasetAndSetup || "Not stated in abstract."),
            resultsAndFindings: String(parsed.resultsAndFindings || "Not stated in abstract."),
            comparisonWithExisting: String(parsed.comparisonWithExisting || "Not stated in abstract."),
            advantages: Array.isArray(parsed.advantages) ? parsed.advantages.map(String) : [],
            limitations: Array.isArray(parsed.limitations) ? parsed.limitations.map(String) : [],
            futureScope: String(parsed.futureScope || "Not stated in abstract."),
            finalTakeaway: String(parsed.finalTakeaway || ""),
            generatedAt: Date.now(),
            cached: false,
          };
          setCachedPaperSummary(
            paperId,
            summary.problem,
            summary.methodology.workflow,
            summary.resultsAndFindings,
            JSON.stringify(summary)
          );
          return summary;
        }
      }
    } catch (e) {
      console.warn("AI summary fallback to extractive:", e);
    }
  }

  const extractive = extractGroundedSummary(paperId, title, cleanAbs, venue);
  setCachedPaperSummary(
    paperId,
    extractive.problem,
    extractive.methodology.workflow,
    extractive.resultsAndFindings,
    JSON.stringify(extractive)
  );
  return extractive;
}
