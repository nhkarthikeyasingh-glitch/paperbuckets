import { DatasetItem, DatasetCategory, ProviderStatus } from "./types";

const DATASET_TIMEOUT_MS = 6500;

// Muted editorial ink pigments (zero neon!)
const EDITORIAL_PIGMENTS = [
  "#E4002B", // vermilion
  "#15803D", // mineral teal
  "#002FA7", // cobalt slate
  "#A46C18", // ochre
  "#6B3A5B", // plum umber
  "#4E6230", // moss olive
  "#52525B", // graphite
];

function stripHtml(input: string | null | undefined): string {
  if (!input) return "";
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

function stableId(prefix: string, raw: string): string {
  const safe = raw
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 64);
  return `${prefix}_${safe || "ds"}`;
}

function formatBytes(bytes: number | null | undefined): string | null {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return null;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

async function fetchWithTimeout(url: string, init: RequestInit = {}): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), DATASET_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function inferMlMetadata(
  name: string,
  desc: string,
  tags: string[]
): {
  dataType: DatasetItem["dataType"];
  mlTask: DatasetItem["mlTask"];
  domain: string;
  suitability: DatasetItem["mlSuitability"];
} {
  const combined = `${name} ${desc} ${tags.join(" ")}`.toLowerCase();

  if (/(mri|x-ray|xray|radiograph|ct scan|fracture|medical|clinical|pathology|retinal|ecg|eeg|tumor|cancer)/.test(combined)) {
    const isDet = /(detect|bbox|bounding|segment|mask|lesion)/.test(combined);
    return {
      dataType: "Image",
      mlTask: isDet ? (combined.includes("segment") ? "Segmentation" : "Object Detection") : "Classification",
      domain: "Biomedical / Imaging",
      suitability: {
        isInferred: true,
        taskFit: isDet
          ? "Diagnostic localization, lesion masking, or abnormality detection"
          : "Automated screening and radiographic pathology classification",
        recommendedModels: isDet ? "U-Net, nnU-Net, YOLOv8, Mask R-CNN" : "DenseNet-121, ConvNeXt, Swin Transformer",
        trainingApplication: "Transfer learning with class-imbalance weighting and patient-level splits",
        evaluationMetrics: isDet ? "Dice, IoU, mAP@0.5" : "AUROC, Sensitivity, Specificity, F1",
      },
    };
  }

  if (/(object detection|bounding box|yolo|coco|localization|detection)/.test(combined) && /(image|vision|video|frame|camera|driving|plant|defect)/.test(combined)) {
    return {
      dataType: "Image",
      mlTask: "Object Detection",
      domain: "Computer Vision",
      suitability: {
        isInferred: true,
        taskFit: "Multi-class object localization and bounding-box detection",
        recommendedModels: "YOLOv8/v11, RT-DETR, Faster R-CNN, DINO",
        trainingApplication: "Supervised detection with mosaic/scale augmentation and NMS tuning",
        evaluationMetrics: "mAP@0.5, mAP@0.5:0.95, Inference FPS",
      },
    };
  }

  if (/(image|vision|photo|pixel|rgb|satellite|cifar|mnist|plant|leaf|crop)/.test(combined)) {
    return {
      dataType: "Image",
      mlTask: combined.includes("segment") ? "Segmentation" : "Classification",
      domain: "Computer Vision",
      suitability: {
        isInferred: true,
        taskFit: "Visual recognition, representation learning, or fine-grained classification",
        recommendedModels: "ResNet, EfficientNet, ViT, DINOv2",
        trainingApplication: "Fine-tuning pretrained visual backbones with standard normalization",
        evaluationMetrics: "Top-1 Accuracy, Macro F1, Confusion Matrix",
      },
    };
  }

  if (/(audio|speech|voice|sound|acoustic|wav|asr|tts)/.test(combined)) {
    return {
      dataType: "Audio",
      mlTask: "Classification",
      domain: "Speech & Acoustics",
      suitability: {
        isInferred: true,
        taskFit: "Audio classification, speech recognition, or acoustic event detection",
        recommendedModels: "Whisper, Wav2Vec 2.0, AST, HuBERT",
        trainingApplication: "Spectrogram or raw-waveform fine-tuning with SpecAugment",
        evaluationMetrics: "WER, Macro F1, Accuracy",
      },
    };
  }

  if (/(text|nlp|language|sentiment|corpus|question|qa|summar|translation|prompt|instruction|dialogue|llm)/.test(combined)) {
    return {
      dataType: "Text",
      mlTask: "NLP",
      domain: "Language / NLP",
      suitability: {
        isInferred: true,
        taskFit: "Language understanding, classification, retrieval, or instruction tuning",
        recommendedModels: "DeBERTa-v3, RoBERTa, ModernBERT, compact causal LLMs (LoRA)",
        trainingApplication: "Tokenized sequence modeling or parameter-efficient fine-tuning",
        evaluationMetrics: "Macro F1, Exact Match, ROUGE-L, Perplexity",
      },
    };
  }

  if (/(time[\s-]?series|forecast|sensor|telemetry|battery|thermal|temperature|climate|weather|voltage|traffic|stock|signal)/.test(combined)) {
    return {
      dataType: "Time-Series",
      mlTask: "Forecasting",
      domain: "Engineering / Signals",
      suitability: {
        isInferred: true,
        taskFit: "Sequential forecasting, anomaly detection, or degradation estimation",
        recommendedModels: "LSTM, TCN, PatchTST, Temporal Fusion Transformer, LightGBM (lagged)",
        trainingApplication: "Chronological train/validation splits with sliding-window scaling",
        evaluationMetrics: "MAE, RMSE, MAPE, R²",
      },
    };
  }

  if (/(multimodal|vqa|caption|image-text|video-text)/.test(combined)) {
    return {
      dataType: "Multimodal",
      mlTask: "Other",
      domain: "Multimodal AI",
      suitability: {
        isInferred: true,
        taskFit: "Cross-modal alignment, captioning, or visual question answering",
        recommendedModels: "CLIP, SigLIP, LLaVA, Qwen-VL",
        trainingApplication: "Contrastive pretraining or multimodal instruction tuning",
        evaluationMetrics: "Recall@K, CIDEr, VQA Accuracy",
      },
    };
  }

  return {
    dataType: "Tabular",
    mlTask: "Classification",
    domain: "General / Scientific",
    suitability: {
      isInferred: true,
      taskFit: "Structured feature modeling, benchmarking, or exploratory analysis",
      recommendedModels: "XGBoost, LightGBM, CatBoost, TabNet, MLP",
      trainingApplication: "k-fold cross-validation with careful feature encoding and leakage checks",
      evaluationMetrics: "ROC-AUC, F1, RMSE, R² (depending on target)",
    },
  };
}

interface DatasetProviderResult {
  datasets: DatasetItem[];
  status: ProviderStatus;
}

// 1. Hugging Face Datasets API
async function fetchHuggingFace(query: string): Promise<DatasetProviderResult> {
  const start = Date.now();
  try {
    const url = `https://huggingface.co/api/datasets?search=${encodeURIComponent(
      query
    )}&limit=12&sort=downloads&direction=-1&full=true`;
    const res = await fetchWithTimeout(url, {
      headers: { "User-Agent": "PaperBuckets/2.0" },
      next: { revalidate: 1800 },
    });
    const latencyMs = Date.now() - start;
    if (!res.ok) {
      return {
        datasets: [],
        status: { name: "Hugging Face", status: "error", count: 0, latencyMs, message: `HTTP ${res.status}` },
      };
    }
    const data = await res.json();
    if (!Array.isArray(data)) {
      return { datasets: [], status: { name: "Hugging Face", status: "ok", count: 0, latencyMs } };
    }

    const datasets: DatasetItem[] = data
      .filter((item: any) => item?.id)
      .map((item: any): DatasetItem => {
        const tags: string[] = Array.isArray(item.tags) ? item.tags.map(String) : [];
        const name = String(item.id);
        const rawDesc = stripHtml(item.description);
        const desc =
          rawDesc.length > 320
            ? `${rawDesc.slice(0, 320)}…`
            : rawDesc || "No description provided by dataset author on Hugging Face.";
        const licenseTag = tags.find((t) => t.startsWith("license:"))?.replace("license:", "");
        const formatTags = tags
          .filter((t) => t.startsWith("format:"))
          .map((t) => t.replace("format:", "").toUpperCase());
        const sizeTag = tags.find((t) => t.startsWith("size_categories:"))?.replace("size_categories:", "");
        const meta = inferMlMetadata(name, desc, tags);
        const isGated = Boolean(item.gated);

        return {
          id: stableId("hf", name),
          name,
          description: desc,
          source: "Hugging Face",
          creator: item.author || name.split("/")[0] || "Unknown",
          domain: meta.domain,
          samplesCount: sizeTag ? `${sizeTag} rows` : null,
          featuresCount: null,
          fileFormats: formatTags.length > 0 ? formatTags : ["See repo"],
          dataType: meta.dataType,
          mlTask: meta.mlTask,
          classes: null,
          license: licenseTag || "See repository card",
          size: null,
          updatedAt: item.lastModified ? String(item.lastModified).slice(0, 10) : null,
          downloads: typeof item.downloads === "number" ? item.downloads : null,
          url: `https://huggingface.co/datasets/${name}`,
          downloadUrl: `https://huggingface.co/datasets/${name}/tree/main`,
          authNote: isGated ? "Gated dataset: Hugging Face login & license acceptance required." : null,
          mlSuitability: meta.suitability,
          category: `${meta.mlTask} · ${meta.dataType}`,
          categoryId: "",
          categoryColor: "#52525B",
        };
      });

    return {
      datasets,
      status: { name: "Hugging Face", status: "ok", count: datasets.length, latencyMs },
    };
  } catch (err: any) {
    return {
      datasets: [],
      status: {
        name: "Hugging Face",
        status: err?.name === "AbortError" ? "timeout" : "error",
        count: 0,
        latencyMs: Date.now() - start,
        message: err?.name === "AbortError" ? "Timed out" : "Request failed",
      },
    };
  }
}

// 2. OpenML Datasets API
async function fetchOpenML(query: string): Promise<DatasetProviderResult> {
  const start = Date.now();
  try {
    const keyword = query.trim().split(/\s+/)[0] || query.trim();
    const url = `https://www.openml.org/api/v1/json/data/list/data_name/${encodeURIComponent(
      keyword
    )}/limit/10`;
    const res = await fetchWithTimeout(url, { next: { revalidate: 1800 } });
    const latencyMs = Date.now() - start;
    if (!res.ok) {
      // OpenML returns 412 when no datasets match that name
      if (res.status === 412 || res.status === 404) {
        return { datasets: [], status: { name: "OpenML", status: "ok", count: 0, latencyMs } };
      }
      return {
        datasets: [],
        status: { name: "OpenML", status: "error", count: 0, latencyMs, message: `HTTP ${res.status}` },
      };
    }
    const data = await res.json();
    const list = Array.isArray(data?.data?.dataset) ? data.data.dataset : [];

    const datasets: DatasetItem[] = list.map((item: any): DatasetItem => {
      const qualities: Record<string, string> = {};
      if (Array.isArray(item.quality)) {
        for (const q of item.quality) {
          if (q?.name && q?.value !== undefined) qualities[q.name] = String(q.value);
        }
      }
      const numInstances = qualities.NumberOfInstances ? Number(qualities.NumberOfInstances) : null;
      const numFeatures = qualities.NumberOfFeatures ? Number(qualities.NumberOfFeatures) : null;
      const numClasses = qualities.NumberOfClasses ? Number(qualities.NumberOfClasses) : null;
      const name = String(item.name || `OpenML #${item.did}`);
      const desc = `OpenML dataset #${item.did} (${item.format || "ARFF"} format, status: ${
        item.status || "active"
      }).`;
      const meta = inferMlMetadata(name, desc, [String(item.format || "")]);
      const mlTask: DatasetItem["mlTask"] =
        numClasses !== null && numClasses > 0 ? "Classification" : numClasses === 0 ? "Regression" : meta.mlTask;

      return {
        id: stableId("openml", String(item.did)),
        name,
        description: desc,
        source: "OpenML",
        creator: "OpenML Community",
        domain: meta.domain,
        samplesCount: numInstances !== null && Number.isFinite(numInstances) ? `${Math.round(numInstances).toLocaleString()} rows` : null,
        featuresCount: numFeatures !== null && Number.isFinite(numFeatures) ? `${Math.round(numFeatures)} features` : null,
        fileFormats: [String(item.format || "ARFF").toUpperCase()],
        dataType: "Tabular",
        mlTask,
        classes: numClasses !== null && numClasses > 0 ? `${Math.round(numClasses)} classes` : null,
        license: "See OpenML page",
        size: null,
        updatedAt: null,
        downloads: null,
        url: `https://www.openml.org/d/${item.did}`,
        downloadUrl: item.file_id ? `https://www.openml.org/data/v1/download/${item.file_id}` : null,
        authNote: null,
        mlSuitability: { ...meta.suitability, isInferred: true },
        category: `${mlTask} · Tabular`,
        categoryId: "",
        categoryColor: "#52525B",
      };
    });

    return {
      datasets,
      status: { name: "OpenML", status: "ok", count: datasets.length, latencyMs },
    };
  } catch (err: any) {
    return {
      datasets: [],
      status: {
        name: "OpenML",
        status: err?.name === "AbortError" ? "timeout" : "error",
        count: 0,
        latencyMs: Date.now() - start,
        message: err?.name === "AbortError" ? "Timed out" : "Request failed",
      },
    };
  }
}

// 3. Zenodo Research Datasets API
async function fetchZenodo(query: string): Promise<DatasetProviderResult> {
  const start = Date.now();
  try {
    const url = `https://zenodo.org/api/records?q=${encodeURIComponent(
      query
    )}&type=dataset&size=10&sort=bestmatch`;
    const res = await fetchWithTimeout(url, {
      headers: { "User-Agent": "PaperBuckets/2.0 (https://paperbuckets.app)" },
      next: { revalidate: 1800 },
    });
    const latencyMs = Date.now() - start;
    if (!res.ok) {
      return {
        datasets: [],
        status: { name: "Zenodo", status: "error", count: 0, latencyMs, message: `HTTP ${res.status}` },
      };
    }
    const data = await res.json();
    const hits = Array.isArray(data?.hits?.hits) ? data.hits.hits : [];

    const datasets: DatasetItem[] = hits.map((hit: any): DatasetItem => {
      const m = hit.metadata || {};
      const name = stripHtml(m.title || `Zenodo #${hit.id}`);
      const rawDesc = stripHtml(m.description);
      const desc =
        rawDesc.length > 320
          ? `${rawDesc.slice(0, 320)}…`
          : rawDesc || "No description provided on Zenodo.";
      const creators = Array.isArray(m.creators)
        ? m.creators.map((c: any) => c?.name).filter(Boolean).slice(0, 3).join(", ")
        : "Unknown";
      const files = Array.isArray(hit.files) ? hit.files : [];
      const totalBytes = files.reduce((sum: number, f: any) => sum + (Number(f?.size) || 0), 0);
      const formats: string[] = Array.from(
        new Set<string>(
          files
            .map((f: any) => String(f?.key || "").split(".").pop()?.toUpperCase() || "")
            .filter((ext: string): ext is string => Boolean(ext && ext.length <= 6))
        )
      ).slice(0, 4);
      const isRestricted = m.access_right && m.access_right !== "open";
      const meta = inferMlMetadata(name, desc, formats);

      return {
        id: stableId("zenodo", String(hit.id)),
        name,
        description: desc,
        source: "Zenodo",
        creator: creators || "Unknown",
        domain: meta.domain,
        samplesCount: files.length > 0 ? `${files.length} file${files.length === 1 ? "" : "s"}` : null,
        featuresCount: null,
        fileFormats: formats.length > 0 ? formats : ["See record"],
        dataType: meta.dataType,
        mlTask: meta.mlTask,
        classes: null,
        license: m.license?.id ? String(m.license.id).toUpperCase() : m.access_right || "See record",
        size: formatBytes(totalBytes),
        updatedAt: hit.updated ? String(hit.updated).slice(0, 10) : m.publication_date || null,
        downloads: typeof hit.stats?.downloads === "number" ? hit.stats.downloads : null,
        url: hit.links?.self_html || hit.links?.html || `https://zenodo.org/records/${hit.id}`,
        downloadUrl: !isRestricted && files[0]?.links?.self ? files[0].links.self : null,
        authNote: isRestricted ? `Access right: ${m.access_right}. Check Zenodo page for request procedure.` : null,
        mlSuitability: meta.suitability,
        category: `${meta.mlTask} · ${meta.dataType}`,
        categoryId: "",
        categoryColor: "#52525B",
      };
    });

    return {
      datasets,
      status: { name: "Zenodo", status: "ok", count: datasets.length, latencyMs },
    };
  } catch (err: any) {
    return {
      datasets: [],
      status: {
        name: "Zenodo",
        status: err?.name === "AbortError" ? "timeout" : "error",
        count: 0,
        latencyMs: Date.now() - start,
        message: err?.name === "AbortError" ? "Timed out" : "Request failed",
      },
    };
  }
}

// 4. Figshare Public API (item_type = 3 means Dataset)
async function fetchFigshare(query: string): Promise<DatasetProviderResult> {
  const start = Date.now();
  try {
    const res = await fetchWithTimeout("https://api.figshare.com/v2/articles/search", {
      method: "POST",
      headers: { "Content-Type": "application/json", "User-Agent": "PaperBuckets/2.0" },
      body: JSON.stringify({ search_for: query, item_type: 3, page_size: 8 }),
    });
    const latencyMs = Date.now() - start;
    if (!res.ok) {
      return {
        datasets: [],
        status: { name: "Figshare", status: "error", count: 0, latencyMs, message: `HTTP ${res.status}` },
      };
    }
    const items = await res.json();
    if (!Array.isArray(items)) {
      return { datasets: [], status: { name: "Figshare", status: "ok", count: 0, latencyMs } };
    }

    const datasets: DatasetItem[] = items
      .filter((it: any) => it?.title && it?.url_public_html)
      .map((it: any): DatasetItem => {
        const name = stripHtml(it.title);
        const desc = `Research dataset published on Figshare${
          it.doi ? ` (DOI: ${it.doi})` : ""
        }. Open the repository page to inspect files and license details.`;
        const meta = inferMlMetadata(name, desc, []);

        return {
          id: stableId("figshare", String(it.id)),
          name,
          description: desc,
          source: "Figshare",
          creator: "Figshare Contributor",
          domain: meta.domain,
          samplesCount: null,
          featuresCount: null,
          fileFormats: ["See Figshare"],
          dataType: meta.dataType,
          mlTask: meta.mlTask,
          classes: null,
          license: "See Figshare record",
          size: null,
          updatedAt: it.published_date ? String(it.published_date).slice(0, 10) : null,
          downloads: null,
          url: it.url_public_html,
          downloadUrl: null,
          authNote: null,
          mlSuitability: meta.suitability,
          category: `${meta.mlTask} · ${meta.dataType}`,
          categoryId: "",
          categoryColor: "#52525B",
        };
      });

    return {
      datasets,
      status: { name: "Figshare", status: "ok", count: datasets.length, latencyMs },
    };
  } catch (err: any) {
    return {
      datasets: [],
      status: {
        name: "Figshare",
        status: err?.name === "AbortError" ? "timeout" : "error",
        count: 0,
        latencyMs: Date.now() - start,
        message: err?.name === "AbortError" ? "Timed out" : "Request failed",
      },
    };
  }
}

// 5. Harvard Dataverse Public Search API
async function fetchDataverse(query: string): Promise<DatasetProviderResult> {
  const start = Date.now();
  try {
    const url = `https://dataverse.harvard.edu/api/search?q=${encodeURIComponent(
      query
    )}&type=dataset&per_page=8`;
    const res = await fetchWithTimeout(url, { next: { revalidate: 1800 } });
    const latencyMs = Date.now() - start;
    if (!res.ok) {
      return {
        datasets: [],
        status: { name: "Harvard Dataverse", status: "error", count: 0, latencyMs, message: `HTTP ${res.status}` },
      };
    }
    const json = await res.json();
    const items = Array.isArray(json?.data?.items) ? json.data.items : [];

    const datasets: DatasetItem[] = items
      .filter((it: any) => it?.name && it?.url)
      .map((it: any): DatasetItem => {
        const name = stripHtml(it.name);
        const rawDesc = stripHtml(it.description);
        const desc =
          rawDesc.length > 320
            ? `${rawDesc.slice(0, 320)}…`
            : rawDesc || "Academic dataset hosted on Harvard Dataverse.";
        const authors = Array.isArray(it.authors) ? it.authors.slice(0, 3).join(", ") : "Unknown";
        const meta = inferMlMetadata(name, desc, Array.isArray(it.subjects) ? it.subjects : []);

        return {
          id: stableId("dv", String(it.global_id || name)),
          name,
          description: desc,
          source: "Harvard Dataverse",
          creator: authors,
          domain: Array.isArray(it.subjects) && it.subjects[0] ? String(it.subjects[0]) : meta.domain,
          samplesCount: typeof it.fileCount === "number" ? `${it.fileCount} files` : null,
          featuresCount: null,
          fileFormats: ["See Dataverse"],
          dataType: meta.dataType,
          mlTask: meta.mlTask,
          classes: null,
          license: "See Dataverse terms",
          size: null,
          updatedAt: it.published_at ? String(it.published_at).slice(0, 10) : null,
          downloads: null,
          url: it.url,
          downloadUrl: null,
          authNote: null,
          mlSuitability: meta.suitability,
          category: `${meta.mlTask} · ${meta.dataType}`,
          categoryId: "",
          categoryColor: "#52525B",
        };
      });

    return {
      datasets,
      status: { name: "Harvard Dataverse", status: "ok", count: datasets.length, latencyMs },
    };
  } catch (err: any) {
    return {
      datasets: [],
      status: {
        name: "Harvard Dataverse",
        status: err?.name === "AbortError" ? "timeout" : "error",
        count: 0,
        latencyMs: Date.now() - start,
        message: err?.name === "AbortError" ? "Timed out" : "Request failed",
      },
    };
  }
}

export async function searchDatasets(query: string): Promise<{
  datasets: DatasetItem[];
  categories: DatasetCategory[];
  sourcesQueried: string[];
  providerStatuses: ProviderStatus[];
}> {
  const cleanQuery = query.trim();
  if (!cleanQuery) {
    return { datasets: [], categories: [], sourcesQueried: [], providerStatuses: [] };
  }

  const settled = await Promise.allSettled([
    fetchHuggingFace(cleanQuery),
    fetchOpenML(cleanQuery),
    fetchZenodo(cleanQuery),
    fetchFigshare(cleanQuery),
    fetchDataverse(cleanQuery),
  ]);

  const rawList: DatasetItem[] = [];
  const providerStatuses: ProviderStatus[] = [];
  for (const r of settled) {
    if (r.status === "fulfilled") {
      rawList.push(...r.value.datasets);
      providerStatuses.push(r.value.status);
    }
  }

  // Deduplicate by normalized name + source (or exact url)
  const seen = new Set<string>();
  const unique: DatasetItem[] = [];
  for (const d of rawList) {
    const key = d.name.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (!key || seen.has(key)) continue;
    seen.add(key);
    unique.push(d);
  }

  // Build dynamic categories
  const map = new Map<string, DatasetItem[]>();
  for (const d of unique) {
    const label = d.category || `${d.mlTask} · ${d.dataType}`;
    const list = map.get(label) || [];
    list.push(d);
    map.set(label, list);
  }

  const categories: DatasetCategory[] = Array.from(map.entries())
    .sort((a, b) => b[1].length - a[1].length)
    .map(([title, items], idx) => {
      const color = EDITORIAL_PIGMENTS[idx % EDITORIAL_PIGMENTS.length];
      const id = title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      for (const item of items) {
        item.categoryId = id;
        item.categoryColor = color;
      }
      return {
        id,
        title,
        description: `${items.length} real repository record${
          items.length === 1 ? "" : "s"
        } matched to ${title.toLowerCase()}.`,
        color,
        datasetCount: items.length,
      };
    });

  return {
    datasets: unique,
    categories,
    sourcesQueried: providerStatuses.filter((s) => s.status === "ok").map((s) => s.name),
    providerStatuses,
  };
}
