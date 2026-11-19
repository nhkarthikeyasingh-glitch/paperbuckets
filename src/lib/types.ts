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

export interface PaperSummary {
  problem: string;
  approach: string;
  findings: string;
  generatedAt: number;
  cached: boolean;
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

export interface SearchHistoryItem {
  id: string;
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
  tookMs: number;
}
