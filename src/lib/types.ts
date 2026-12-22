export type SourceProviderName =
  | "OpenAlex"
  | "Semantic Scholar"
  | "arXiv"
  | "Crossref"
  | "Web Discovery";

export type DatasetProviderName =
  | "Hugging Face"
  | "OpenML"
  | "Zenodo"
  | "Figshare"
  | "Harvard Dataverse";

export interface ProviderStatus {
  name: string;
  status: "ok" | "error" | "timeout" | "rate_limited" | "unconfigured";
  count: number;
  latencyMs: number;
  message?: string;
}

export interface PaperItem {
  id: string;
  title: string;
  authors: string[];
  affiliations?: string[];
  year: number | null;
  publishedDate?: string | null;
  venue: string;
  publicationType?: string | null;
  doi: string | null;
  arxivId?: string | null;
  url: string;
  pdfUrl: string | null;
  abstract: string;
  citationCount: number | null;
  sources: string[];
  /** Primary bucket label */
  category: string;
  categorySlug: string;
  categoryColor: string;
  /** Multi-bucket membership: a paper can belong to 1+ sub-approaches */
  categories: string[];
  categorySlugs: string[];
  openAccess: boolean;
  isOpenAccessPdf: boolean;
  keyInsights?: string[];
  associatedDatasets?: string[];
  sourceKind: "academic" | "web";
}

export interface SubApproachBucket {
  id: string;
  title: string;
  slug: string;
  description: string;
  color: string;
  paperCount: number;
  keywords: string[];
  isFallback?: boolean;
  method: "ai" | "heuristic";
}

export interface DetailedPaperSummary {
  paperId: string;
  sourceType: "abstract" | "full_text" | "extracted";
  engine: "gemini" | "groq" | "extractive";
  overview: string;
  background: string;
  problem: string;
  objectives: string;
  existingMethods: string;
  methodology: {
    inputData: string;
    preprocessing: string;
    algorithms: string;
    workflow: string;
    output: string;
  };
  architecture: string;
  toolsAndTech: string[];
  datasetAndSetup: string;
  resultsAndFindings: string;
  comparisonWithExisting: string;
  advantages: string[];
  limitations: string[];
  futureScope: string;
  finalTakeaway: string;
  generatedAt: number;
  cached: boolean;
}

export interface DatasetItem {
  id: string;
  name: string;
  description: string;
  source: DatasetProviderName | string;
  creator: string;
  domain: string;
  samplesCount?: string | null;
  featuresCount?: string | null;
  fileFormats: string[];
  dataType:
    | "Image"
    | "Text"
    | "Tabular"
    | "Time-Series"
    | "Audio"
    | "Multimodal"
    | "Other";
  mlTask:
    | "Classification"
    | "Object Detection"
    | "Regression"
    | "NLP"
    | "Segmentation"
    | "Clustering"
    | "Forecasting"
    | "Other";
  classes?: string | null;
  license: string;
  size?: string | null;
  updatedAt?: string | null;
  downloads?: number | null;
  url: string;
  downloadUrl?: string | null;
  authNote?: string | null;
  mlSuitability: {
    isInferred: true;
    taskFit: string;
    recommendedModels: string;
    trainingApplication: string;
    evaluationMetrics: string;
  };
  associatedPapers?: string[];
  category: string;
  categoryId: string;
  categoryColor: string;
}

export interface DatasetCategory {
  id: string;
  title: string;
  description: string;
  color: string;
  datasetCount: number;
}

export interface UserSession {
  id: string;
  email: string;
}

export interface SavedPaperRecord {
  id: string;
  userId: string;
  paperId: string;
  title: string;
  authors: string;
  year: number | null;
  venue: string;
  doi: string | null;
  url: string;
  pdfUrl: string | null;
  category: string;
  abstract: string;
  citationCount: number | null;
  sources: string[];
  openAccess: boolean;
  createdAt: number;
}

export interface SavedDatasetRecord {
  id: string;
  userId: string;
  datasetId: string;
  name: string;
  description: string;
  source: string;
  dataType: string;
  mlTask: string;
  license: string;
  url: string;
  downloadUrl: string | null;
  createdAt: number;
}

export interface ResearchCollection {
  id: string;
  userId: string;
  name: string;
  description: string;
  color: string;
  itemCount: number;
  paperIds: string[];
  createdAt: number;
  updatedAt: number;
}

export interface PaperNote {
  id: string;
  userId: string;
  paperId: string;
  paperTitle: string;
  content: string;
  updatedAt: number;
}

export interface SearchHistoryItem {
  id: string;
  userId: string;
  searchType: "paper" | "dataset";
  query: string;
  resultCount: number;
  categories: string[];
  createdAt: number;
}

export interface TimelinePoint {
  year: number;
  count: number;
  citations: number;
}

export interface ResearchInsights {
  topKeywords: string[];
  openAccessShare: number;
  yearSpan: [number, number] | null;
  dominantApproach: string | null;
  timeline: TimelinePoint[];
}

export interface SearchResponse {
  query: string;
  totalFound: number;
  totalCount: number;
  duplicatesRemoved: number;
  buckets: SubApproachBucket[];
  papers: PaperItem[];
  sourcesQueried: string[];
  providerStatuses: ProviderStatus[];
  categorizationMethod: "ai" | "heuristic";
  googleScholarUrl: string;
  webResourcesCount: number;
  insights: ResearchInsights;
  cached: boolean;
  tookMs: number;
}

export interface DatasetSearchResponse {
  query: string;
  totalCount: number;
  categories: DatasetCategory[];
  datasets: DatasetItem[];
  sourcesQueried: string[];
  providerStatuses: ProviderStatus[];
  cached: boolean;
  tookMs: number;
}

export type CitationFormat = "bibtex" | "apa" | "ieee" | "mla" | "ris";
