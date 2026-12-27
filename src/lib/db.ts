import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type {
  PaperItem,
  SavedPaperRecord,
  SavedDatasetRecord,
  SearchHistoryItem,
  ResearchCollection,
  PaperNote,
} from "./types";

// On Vercel / serverless environments the project directory is read-only,
// so store the ephemeral SQLite cache in os.tmpdir() (/tmp).
function resolveDbPath(): string {
  if (process.env.SQLITE_DB_PATH) return process.env.SQLITE_DB_PATH;
  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    return path.join(os.tmpdir(), "paperbuckets.db");
  }
  const localPath = path.join(process.cwd(), "paperbuckets.db");
  try {
    fs.accessSync(process.cwd(), fs.constants.W_OK);
    return localPath;
  } catch {
    return path.join(os.tmpdir(), "paperbuckets.db");
  }
}

const DB_PATH = resolveDbPath();

// Load node:sqlite lazily via require so build-time static analysis works on all Node versions
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { DatabaseSync } = require("node:sqlite") as typeof import("node:sqlite");

let dbInstance: InstanceType<typeof DatabaseSync> | null = null;

export function getDb(): InstanceType<typeof DatabaseSync> {
  if (!dbInstance) {
    dbInstance = new DatabaseSync(DB_PATH);
    dbInstance.exec("PRAGMA journal_mode = WAL;");
    dbInstance.exec("PRAGMA synchronous = NORMAL;");
    dbInstance.exec("PRAGMA foreign_keys = ON;");
    initializeSchema(dbInstance);
  }
  return dbInstance;
}

function safeAddColumn(db: InstanceType<typeof DatabaseSync>, table: string, column: string, definition: string) {
  try {
    const cols = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
    if (!cols.some((c) => c.name === column)) {
      db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
    }
  } catch {
    // ignore if table doesn't exist yet
  }
}

function initializeSchema(db: InstanceType<typeof DatabaseSync>) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS otp_codes (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL,
      code_hash TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      used INTEGER DEFAULT 0,
      attempts INTEGER DEFAULT 0,
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_otp_email ON otp_codes(email);

    CREATE TABLE IF NOT EXISTS password_reset_tokens (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      token_hash TEXT UNIQUE NOT NULL,
      expires_at INTEGER NOT NULL,
      used INTEGER DEFAULT 0,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      token TEXT UNIQUE NOT NULL,
      expires_at INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token);

    CREATE TABLE IF NOT EXISTS saved_papers (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      paper_id TEXT NOT NULL,
      title TEXT NOT NULL,
      authors TEXT NOT NULL,
      year INTEGER,
      venue TEXT NOT NULL,
      doi TEXT,
      url TEXT NOT NULL,
      pdf_url TEXT,
      category TEXT NOT NULL,
      abstract TEXT DEFAULT '',
      citation_count INTEGER,
      sources TEXT DEFAULT '[]',
      open_access INTEGER DEFAULT 0,
      summary TEXT,
      created_at INTEGER NOT NULL,
      UNIQUE(user_id, paper_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_saved_user ON saved_papers(user_id);

    CREATE TABLE IF NOT EXISTS saved_datasets (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      dataset_id TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      source TEXT NOT NULL,
      data_type TEXT NOT NULL,
      ml_task TEXT NOT NULL,
      license TEXT DEFAULT 'See source',
      url TEXT NOT NULL,
      download_url TEXT,
      created_at INTEGER NOT NULL,
      UNIQUE(user_id, dataset_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_saved_datasets_user ON saved_datasets(user_id);

    CREATE TABLE IF NOT EXISTS research_collections (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT DEFAULT '',
      color TEXT DEFAULT '#C44323',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_collections_user ON research_collections(user_id);

    CREATE TABLE IF NOT EXISTS collection_items (
      id TEXT PRIMARY KEY,
      collection_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      paper_id TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      UNIQUE(collection_id, paper_id),
      FOREIGN KEY (collection_id) REFERENCES research_collections(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS paper_notes (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      paper_id TEXT NOT NULL,
      paper_title TEXT DEFAULT '',
      content TEXT NOT NULL,
      updated_at INTEGER NOT NULL,
      UNIQUE(user_id, paper_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_notes_user ON paper_notes(user_id);

    CREATE TABLE IF NOT EXISTS search_history (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      search_type TEXT NOT NULL DEFAULT 'paper',
      query TEXT NOT NULL,
      result_count INTEGER NOT NULL,
      categories TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_history_user ON search_history(user_id);

    CREATE TABLE IF NOT EXISTS paper_summaries_cache (
      paper_id TEXT PRIMARY KEY,
      problem TEXT NOT NULL,
      approach TEXT NOT NULL,
      findings TEXT NOT NULL,
      raw_summary TEXT,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS paper_details_cache (
      paper_id TEXT PRIMARY KEY,
      full_data TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS papers_store (
      paper_id TEXT PRIMARY KEY,
      payload TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS search_cache (
      cache_key TEXT PRIMARY KEY,
      payload TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      created_at INTEGER NOT NULL
    );
  `);

  // Safe migrations for existing pre-upgrade DBs
  safeAddColumn(db, "otp_codes", "attempts", "INTEGER DEFAULT 0");
  safeAddColumn(db, "saved_papers", "abstract", "TEXT DEFAULT ''");
  safeAddColumn(db, "saved_papers", "citation_count", "INTEGER");
  safeAddColumn(db, "saved_papers", "sources", "TEXT DEFAULT '[]'");
  safeAddColumn(db, "saved_papers", "open_access", "INTEGER DEFAULT 0");
  safeAddColumn(db, "saved_datasets", "license", "TEXT DEFAULT 'See source'");
}

function safeJsonParse<T>(val: string | null | undefined, fallback: T): T {
  if (!val) return fallback;
  try {
    return JSON.parse(val) as T;
  } catch {
    return fallback;
  }
}

// ---------- USERS ----------
export function getUserByEmail(email: string) {
  const db = getDb();
  return db
    .prepare("SELECT * FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1")
    .get(email) as { id: string; email: string; password_hash: string; created_at: number } | undefined;
}

export function getUserById(id: string) {
  const db = getDb();
  return db
    .prepare("SELECT id, email, created_at FROM users WHERE id = ? LIMIT 1")
    .get(id) as { id: string; email: string; created_at: number } | undefined;
}

export function createUser(id: string, email: string, passwordHash: string) {
  const db = getDb();
  const now = Date.now();
  db.prepare(
    "INSERT INTO users (id, email, password_hash, created_at) VALUES (?, LOWER(?), ?, ?)"
  ).run(id, email, passwordHash, now);
  return { id, email: email.toLowerCase(), created_at: now };
}

// ---------- OTP ----------
export function getLastOtpTimestamp(email: string): number | null {
  const db = getDb();
  const row = db
    .prepare("SELECT created_at FROM otp_codes WHERE LOWER(email) = LOWER(?) ORDER BY created_at DESC LIMIT 1")
    .get(email) as { created_at: number } | undefined;
  return row ? row.created_at : null;
}

export function storeOtp(id: string, email: string, codeHash: string, expiresAt: number) {
  const db = getDb();
  db.prepare("UPDATE otp_codes SET used = 1 WHERE LOWER(email) = LOWER(?) AND used = 0").run(email);
  db.prepare(
    "INSERT INTO otp_codes (id, email, code_hash, expires_at, used, attempts, created_at) VALUES (?, LOWER(?), ?, ?, 0, 0, ?)"
  ).run(id, email, codeHash, expiresAt, Date.now());
}

export function getLatestActiveOtp(email: string) {
  const db = getDb();
  return db
    .prepare(
      "SELECT * FROM otp_codes WHERE LOWER(email) = LOWER(?) AND used = 0 AND expires_at > ? ORDER BY created_at DESC LIMIT 1"
    )
    .get(email, Date.now()) as
    | { id: string; email: string; code_hash: string; expires_at: number; used: number; attempts: number }
    | undefined;
}

export function incrementOtpAttempts(id: string) {
  const db = getDb();
  db.prepare("UPDATE otp_codes SET attempts = COALESCE(attempts, 0) + 1 WHERE id = ?").run(id);
}

export function markOtpUsed(id: string) {
  const db = getDb();
  db.prepare("UPDATE otp_codes SET used = 1 WHERE id = ?").run(id);
}

// ---------- PASSWORD RESET ----------
export function storePasswordResetToken(id: string, userId: string, tokenHash: string, expiresAt: number) {
  const db = getDb();
  db.prepare("UPDATE password_reset_tokens SET used = 1 WHERE user_id = ?").run(userId);
  db.prepare(
    "INSERT INTO password_reset_tokens (id, user_id, token_hash, expires_at, used, created_at) VALUES (?, ?, ?, ?, 0, ?)"
  ).run(id, userId, tokenHash, expiresAt, Date.now());
}

export function getActiveResetToken(tokenHash: string) {
  const db = getDb();
  return db
    .prepare(
      "SELECT * FROM password_reset_tokens WHERE token_hash = ? AND used = 0 AND expires_at > ? LIMIT 1"
    )
    .get(tokenHash, Date.now()) as
    | { id: string; user_id: string; token_hash: string; expires_at: number }
    | undefined;
}

export function updateUserPassword(userId: string, newPasswordHash: string) {
  const db = getDb();
  db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(newPasswordHash, userId);
  db.prepare("UPDATE password_reset_tokens SET used = 1 WHERE user_id = ?").run(userId);
  db.prepare("DELETE FROM sessions WHERE user_id = ?").run(userId);
}

// ---------- SESSIONS ----------
export function createDbSession(id: string, userId: string, token: string, expiresAt: number) {
  const db = getDb();
  db.prepare(
    "INSERT INTO sessions (id, user_id, token, expires_at, created_at) VALUES (?, ?, ?, ?, ?)"
  ).run(id, userId, token, expiresAt, Date.now());
}

export function getSessionByToken(token: string) {
  const db = getDb();
  return db
    .prepare(
      `SELECT s.id, s.token, s.expires_at, u.id AS user_id, u.email
       FROM sessions s JOIN users u ON s.user_id = u.id
       WHERE s.token = ? AND s.expires_at > ? LIMIT 1`
    )
    .get(token, Date.now()) as
    | { id: string; token: string; expires_at: number; user_id: string; email: string }
    | undefined;
}

export function deleteSessionByToken(token: string) {
  getDb().prepare("DELETE FROM sessions WHERE token = ?").run(token);
}

// ---------- PAPERS STORE (for /papers/[id] detail routes) ----------
export function upsertPapersBatch(papers: PaperItem[]) {
  if (papers.length === 0) return;
  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO papers_store (paper_id, payload, updated_at)
    VALUES (?, ?, ?)
    ON CONFLICT(paper_id) DO UPDATE SET
      payload = excluded.payload,
      updated_at = excluded.updated_at
  `);
  const now = Date.now();
  db.exec("BEGIN");
  try {
    for (const p of papers) {
      stmt.run(p.id, JSON.stringify(p), now);
    }
    db.exec("COMMIT");
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}

export function getStoredPaperById(paperId: string): PaperItem | null {
  const db = getDb();
  const row = db
    .prepare("SELECT payload FROM papers_store WHERE paper_id = ? LIMIT 1")
    .get(paperId) as { payload: string } | undefined;
  return row ? safeJsonParse<PaperItem | null>(row.payload, null) : null;
}

// ---------- SEARCH CACHE ----------
export function getSearchCache<T>(key: string): T | null {
  const db = getDb();
  const row = db
    .prepare("SELECT payload, expires_at FROM search_cache WHERE cache_key = ? LIMIT 1")
    .get(key) as { payload: string; expires_at: number } | undefined;
  if (!row || row.expires_at <= Date.now()) return null;
  return safeJsonParse<T | null>(row.payload, null);
}

export function setSearchCache(key: string, payload: unknown, ttlMs: number) {
  const db = getDb();
  const now = Date.now();
  db.prepare(`
    INSERT INTO search_cache (cache_key, payload, expires_at, created_at)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(cache_key) DO UPDATE SET
      payload = excluded.payload,
      expires_at = excluded.expires_at,
      created_at = excluded.created_at
  `).run(key, JSON.stringify(payload), now + ttlMs, now);
}

// ---------- SAVED PAPERS ----------
export function saveUserPaper(record: {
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
  abstract?: string;
  citationCount?: number | null;
  sources?: string[];
  openAccess?: boolean;
  summary?: string | null;
}) {
  const db = getDb();
  db.prepare(`
    INSERT INTO saved_papers
      (id, user_id, paper_id, title, authors, year, venue, doi, url, pdf_url, category, abstract, citation_count, sources, open_access, summary, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_id, paper_id) DO UPDATE SET
      category = excluded.category,
      abstract = CASE WHEN excluded.abstract != '' THEN excluded.abstract ELSE saved_papers.abstract END,
      citation_count = COALESCE(excluded.citation_count, saved_papers.citation_count),
      pdf_url = COALESCE(excluded.pdf_url, saved_papers.pdf_url),
      summary = COALESCE(excluded.summary, saved_papers.summary)
  `).run(
    record.id,
    record.userId,
    record.paperId,
    record.title,
    record.authors,
    record.year,
    record.venue,
    record.doi,
    record.url,
    record.pdfUrl,
    record.category,
    record.abstract || "",
    record.citationCount ?? null,
    JSON.stringify(record.sources || []),
    record.openAccess ? 1 : 0,
    record.summary ?? null,
    Date.now()
  );
}

export function getUserSavedPapers(userId: string): SavedPaperRecord[] {
  const rows = getDb()
    .prepare("SELECT * FROM saved_papers WHERE user_id = ? ORDER BY created_at DESC")
    .all(userId) as any[];
  return rows.map((r) => ({
    id: r.id,
    userId: r.user_id,
    paperId: r.paper_id,
    title: r.title,
    authors: r.authors,
    year: r.year ?? null,
    venue: r.venue,
    doi: r.doi ?? null,
    url: r.url,
    pdfUrl: r.pdf_url ?? null,
    category: r.category,
    abstract: r.abstract || "",
    citationCount: r.citation_count ?? null,
    sources: safeJsonParse<string[]>(r.sources, []),
    openAccess: Boolean(r.open_access),
    createdAt: r.created_at,
  }));
}

export function removeUserSavedPaper(userId: string, paperId: string) {
  getDb()
    .prepare("DELETE FROM saved_papers WHERE user_id = ? AND paper_id = ?")
    .run(userId, paperId);
}

// ---------- SAVED DATASETS ----------
export function saveUserDataset(record: {
  id: string;
  userId: string;
  datasetId: string;
  name: string;
  description: string;
  source: string;
  dataType: string;
  mlTask: string;
  license?: string;
  url: string;
  downloadUrl: string | null;
}) {
  getDb()
    .prepare(`
      INSERT INTO saved_datasets
        (id, user_id, dataset_id, name, description, source, data_type, ml_task, license, url, download_url, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(user_id, dataset_id) DO UPDATE SET
        name = excluded.name,
        description = excluded.description,
        license = excluded.license
    `)
    .run(
      record.id,
      record.userId,
      record.datasetId,
      record.name,
      record.description,
      record.source,
      record.dataType,
      record.mlTask,
      record.license || "See source",
      record.url,
      record.downloadUrl,
      Date.now()
    );
}

export function getUserSavedDatasets(userId: string): SavedDatasetRecord[] {
  const rows = getDb()
    .prepare("SELECT * FROM saved_datasets WHERE user_id = ? ORDER BY created_at DESC")
    .all(userId) as any[];
  return rows.map((r) => ({
    id: r.id,
    userId: r.user_id,
    datasetId: r.dataset_id,
    name: r.name,
    description: r.description,
    source: r.source,
    dataType: r.data_type,
    mlTask: r.ml_task,
    license: r.license || "See source",
    url: r.url,
    downloadUrl: r.download_url ?? null,
    createdAt: r.created_at,
  }));
}

export function removeUserSavedDataset(userId: string, datasetId: string) {
  getDb()
    .prepare("DELETE FROM saved_datasets WHERE user_id = ? AND dataset_id = ?")
    .run(userId, datasetId);
}

// ---------- RESEARCH COLLECTIONS ----------
export function getUserCollections(userId: string): ResearchCollection[] {
  const db = getDb();
  const cols = db
    .prepare("SELECT * FROM research_collections WHERE user_id = ? ORDER BY updated_at DESC")
    .all(userId) as any[];
  const items = db
    .prepare("SELECT collection_id, paper_id FROM collection_items WHERE user_id = ?")
    .all(userId) as { collection_id: string; paper_id: string }[];
  const map = new Map<string, string[]>();
  for (const it of items) {
    const arr = map.get(it.collection_id) || [];
    arr.push(it.paper_id);
    map.set(it.collection_id, arr);
  }
  return cols.map((c) => {
    const paperIds = map.get(c.id) || [];
    return {
      id: c.id,
      userId: c.user_id,
      name: c.name,
      description: c.description || "",
      color: c.color || "#C44323",
      itemCount: paperIds.length,
      paperIds,
      createdAt: c.created_at,
      updatedAt: c.updated_at,
    };
  });
}

export function createCollection(
  id: string,
  userId: string,
  name: string,
  description = "",
  color = "#C44323"
) {
  const now = Date.now();
  getDb()
    .prepare(
      "INSERT INTO research_collections (id, user_id, name, description, color, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
    )
    .run(id, userId, name, description, color, now, now);
}

export function deleteCollection(userId: string, collectionId: string) {
  getDb()
    .prepare("DELETE FROM research_collections WHERE id = ? AND user_id = ?")
    .run(collectionId, userId);
}

export function toggleCollectionPaper(
  itemId: string,
  userId: string,
  collectionId: string,
  paperId: string
): boolean {
  const db = getDb();
  const owner = db
    .prepare("SELECT id FROM research_collections WHERE id = ? AND user_id = ?")
    .get(collectionId, userId);
  if (!owner) throw new Error("Collection not found");

  const existing = db
    .prepare(
      "SELECT id FROM collection_items WHERE collection_id = ? AND user_id = ? AND paper_id = ?"
    )
    .get(collectionId, userId, paperId);

  if (existing) {
    db.prepare(
      "DELETE FROM collection_items WHERE collection_id = ? AND user_id = ? AND paper_id = ?"
    ).run(collectionId, userId, paperId);
    db.prepare("UPDATE research_collections SET updated_at = ? WHERE id = ?").run(
      Date.now(),
      collectionId
    );
    return false;
  }
  db.prepare(
    "INSERT INTO collection_items (id, collection_id, user_id, paper_id, created_at) VALUES (?, ?, ?, ?, ?)"
  ).run(itemId, collectionId, userId, paperId, Date.now());
  db.prepare("UPDATE research_collections SET updated_at = ? WHERE id = ?").run(
    Date.now(),
    collectionId
  );
  return true;
}

// ---------- RESEARCH NOTES ----------
export function getUserNotes(userId: string, paperId?: string): PaperNote[] {
  const db = getDb();
  const rows = paperId
    ? (db
        .prepare("SELECT * FROM paper_notes WHERE user_id = ? AND paper_id = ? ORDER BY updated_at DESC")
        .all(userId, paperId) as any[])
    : (db
        .prepare("SELECT * FROM paper_notes WHERE user_id = ? ORDER BY updated_at DESC")
        .all(userId) as any[]);
  return rows.map((r) => ({
    id: r.id,
    userId: r.user_id,
    paperId: r.paper_id,
    paperTitle: r.paper_title || "",
    content: r.content,
    updatedAt: r.updated_at,
  }));
}

export function upsertUserNote(
  id: string,
  userId: string,
  paperId: string,
  paperTitle: string,
  content: string
) {
  const now = Date.now();
  getDb()
    .prepare(`
      INSERT INTO paper_notes (id, user_id, paper_id, paper_title, content, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(user_id, paper_id) DO UPDATE SET
        paper_title = excluded.paper_title,
        content = excluded.content,
        updated_at = excluded.updated_at
    `)
    .run(id, userId, paperId, paperTitle, content, now);
  return now;
}

export function deleteUserNote(userId: string, paperId: string) {
  getDb()
    .prepare("DELETE FROM paper_notes WHERE user_id = ? AND paper_id = ?")
    .run(userId, paperId);
}

// ---------- SEARCH HISTORY ----------
export function recordSearchHistory(
  id: string,
  userId: string,
  searchType: "paper" | "dataset",
  query: string,
  resultCount: number,
  categories: string[]
) {
  getDb()
    .prepare(
      "INSERT INTO search_history (id, user_id, search_type, query, result_count, categories, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
    )
    .run(id, userId, searchType, query, resultCount, JSON.stringify(categories), Date.now());
}

export function getUserSearchHistory(
  userId: string,
  searchType?: "paper" | "dataset",
  limit = 25
): SearchHistoryItem[] {
  const db = getDb();
  let query = "SELECT * FROM search_history WHERE user_id = ?";
  const params: (string | number)[] = [userId];
  if (searchType) {
    query += " AND search_type = ?";
    params.push(searchType);
  }
  query += " ORDER BY created_at DESC LIMIT ?";
  params.push(limit);

  const rows = db.prepare(query).all(...params) as any[];
  return rows.map((r) => ({
    id: r.id,
    userId: r.user_id,
    searchType: r.search_type === "dataset" ? "dataset" : "paper",
    query: r.query,
    resultCount: r.result_count,
    categories: safeJsonParse<string[]>(r.categories, []),
    createdAt: r.created_at,
  }));
}

export function deleteHistoryItem(userId: string, historyId: string) {
  getDb()
    .prepare("DELETE FROM search_history WHERE id = ? AND user_id = ?")
    .run(historyId, userId);
}

export function clearUserHistory(userId: string) {
  getDb().prepare("DELETE FROM search_history WHERE user_id = ?").run(userId);
}

// ---------- SUMMARY CACHE ----------
export function getCachedPaperSummary(paperId: string) {
  return getDb()
    .prepare("SELECT * FROM paper_summaries_cache WHERE paper_id = ? LIMIT 1")
    .get(paperId) as
    | {
        paper_id: string;
        problem: string;
        approach: string;
        findings: string;
        raw_summary: string;
        created_at: number;
      }
    | undefined;
}

export function setCachedPaperSummary(
  paperId: string,
  problem: string,
  approach: string,
  findings: string,
  rawSummary = ""
) {
  getDb()
    .prepare(`
      INSERT INTO paper_summaries_cache (paper_id, problem, approach, findings, raw_summary, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(paper_id) DO UPDATE SET
        problem = excluded.problem,
        approach = excluded.approach,
        findings = excluded.findings,
        raw_summary = excluded.raw_summary,
        created_at = excluded.created_at
    `)
    .run(paperId, problem, approach, findings, rawSummary, Date.now());
}

// ---------- PAGE INSPECTOR CACHE ----------
export function getCachedPaperDetails(paperId: string) {
  return getDb()
    .prepare("SELECT * FROM paper_details_cache WHERE paper_id = ? LIMIT 1")
    .get(paperId) as { paper_id: string; full_data: string; created_at: number } | undefined;
}

export function setCachedPaperDetails(paperId: string, fullData: string) {
  getDb()
    .prepare(`
      INSERT INTO paper_details_cache (paper_id, full_data, created_at)
      VALUES (?, ?, ?)
      ON CONFLICT(paper_id) DO UPDATE SET
        full_data = excluded.full_data,
        created_at = excluded.created_at
    `)
    .run(paperId, fullData, Date.now());
}
