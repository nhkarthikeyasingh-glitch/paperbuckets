export interface PaperItem {
  id: string;
  title: string;
  authors: string[];
  year: number;
  venue: string;
  doi: string | null;
  url: string;
  pdfUrl: string | null;
  abstract: string;
  citationCount: number;
  sources: string[];
  category: string;
  categorySlug: string;
  categoryColor: string;
  openAccess: boolean;
  isOpenAccessPdf: boolean;
  keyInsights?: string[];
  associatedDatasets?: string[];
}

export interface SubApproachBucket {
  id: string;
  title: string;
  slug: string;
  description: string;
  color: string;
  icon: string;
  paperCount: number;
  keywords: string[];
}

export interface DetailedPaperSummary {
  paperId: string;
  sourceType: "abstract" | "full_text" | "extracted";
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
  source: "Hugging Face" | "OpenML" | "Zenodo" | "Kaggle" | "UCI Repository";
  creator: string;
  samplesCount?: string;
  featuresCount?: string;
  fileFormats: string[];
  dataType: "Image" | "Text" | "Tabular" | "Time-Series" | "Audio" | "Multimodal" | "Other";
  mlTask: "Classification" | "Object Detection" | "Regression" | "NLP" | "Segmentation" | "Clustering" | "Forecasting" | "Other";
  classes?: string;
  license: string;
  size?: string;
  url: string;
  downloadUrl?: string | null;
  mlSuitability: {
    taskFit: string;
    cvOrNlp: string;
    trainingApplication: string;
    evaluationMetrics: string;
  };
  associatedPapers?: string[];
  category: string;
  categoryColor: string;
}

export interface DatasetCategory {
  id: string;
  title: string;
  description: string;
  color: string;
  icon: string;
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
  year: number;
  venue: string;
  doi: string | null;
  url: string;
  pdfUrl: string | null;
  category: string;
  summary: string | null;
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
  url: string;
  downloadUrl: string | null;
  createdAt: number;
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

export interface SearchResponse {
  query: string;
  totalCount: number;
  buckets: SubApproachBucket[];
  papers: PaperItem[];
  sourcesQueried: string[];
  googleScholarUrl: string;
  webResourcesCount: number;
  tookMs: number;
}

export interface DatasetSearchResponse {
  query: string;
  totalCount: number;
  categories: DatasetCategory[];
  datasets: DatasetItem[];
  sourcesQueried: string[];
  tookMs: number;
}
