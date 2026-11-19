import { DatabaseSync } from "node:sqlite";
import path from "node:path";

const DB_DIR = process.cwd();
const DB_PATH = path.join(DB_DIR, "paperbuckets.db");

let dbInstance: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (!dbInstance) {
    dbInstance = new DatabaseSync(DB_PATH);
    dbInstance.exec("PRAGMA journal_mode = WAL;");
    dbInstance.exec("PRAGMA synchronous = NORMAL;");
    initializeSchema(dbInstance);
  }
  return dbInstance;
}

function initializeSchema(db: DatabaseSync) {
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
      year INTEGER NOT NULL,
      venue TEXT NOT NULL,
      doi TEXT,
      url TEXT NOT NULL,
      pdf_url TEXT,
      category TEXT NOT NULL,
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
      url TEXT NOT NULL,
      download_url TEXT,
      created_at INTEGER NOT NULL,
      UNIQUE(user_id, dataset_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_saved_datasets_user ON saved_datasets(user_id);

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
  `);
}

// User Operations
export function getUserByEmail(email: string) {
  const db = getDb();
  const stmt = db.prepare("SELECT * FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1");
  return stmt.get(email) as { id: string; email: string; password_hash: string; created_at: number } | undefined;
}

export function getUserById(id: string) {
  const db = getDb();
  const stmt = db.prepare("SELECT id, email, created_at FROM users WHERE id = ? LIMIT 1");
  return stmt.get(id) as { id: string; email: string; created_at: number } | undefined;
}

export function createUser(id: string, email: string, passwordHash: string) {
  const db = getDb();
  const stmt = db.prepare("INSERT INTO users (id, email, password_hash, created_at) VALUES (?, LOWER(?), ?, ?)");
  stmt.run(id, email, passwordHash, Date.now());
  return { id, email, created_at: Date.now() };
}

// OTP Operations
export function storeOtp(id: string, email: string, codeHash: string, expiresAt: number) {
  const db = getDb();
  db.prepare("UPDATE otp_codes SET used = 1 WHERE LOWER(email) = LOWER(?) AND used = 0").run(email);
  const stmt = db.prepare("INSERT INTO otp_codes (id, email, code_hash, expires_at, used, created_at) VALUES (?, LOWER(?), ?, ?, 0, ?)");
  stmt.run(id, email, codeHash, expiresAt, Date.now());
}

export function getLatestActiveOtp(email: string) {
  const db = getDb();
  const now = Date.now();
  const stmt = db.prepare("SELECT * FROM otp_codes WHERE LOWER(email) = LOWER(?) AND used = 0 AND expires_at > ? ORDER BY created_at DESC LIMIT 1");
  return stmt.get(email, now) as { id: string; email: string; code_hash: string; expires_at: number; used: number } | undefined;
}

export function markOtpUsed(id: string) {
  const db = getDb();
  db.prepare("UPDATE otp_codes SET used = 1 WHERE id = ?").run(id);
}

// Password Reset Operations
export function storePasswordResetToken(id: string, userId: string, tokenHash: string, expiresAt: number) {
  const db = getDb();
  db.prepare("UPDATE password_reset_tokens SET used = 1 WHERE user_id = ?").run(userId);
  const stmt = db.prepare("INSERT INTO password_reset_tokens (id, user_id, token_hash, expires_at, used, created_at) VALUES (?, ?, ?, ?, 0, ?)");
  stmt.run(id, userId, tokenHash, expiresAt, Date.now());
}

export function getActiveResetToken(tokenHash: string) {
  const db = getDb();
  const now = Date.now();
  const stmt = db.prepare("SELECT * FROM password_reset_tokens WHERE token_hash = ? AND used = 0 AND expires_at > ? LIMIT 1");
  return stmt.get(tokenHash, now) as { id: string; user_id: string; token_hash: string; expires_at: number } | undefined;
}

export function updateUserPassword(userId: string, newPasswordHash: string) {
  const db = getDb();
  db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(newPasswordHash, userId);
  db.prepare("UPDATE password_reset_tokens SET used = 1 WHERE user_id = ?").run(userId);
}

// Session Operations
export function createDbSession(id: string, userId: string, token: string, expiresAt: number) {
  const db = getDb();
  const stmt = db.prepare("INSERT INTO sessions (id, user_id, token, expires_at, created_at) VALUES (?, ?, ?, ?, ?)");
  stmt.run(id, userId, token, expiresAt, Date.now());
}

export function getSessionByToken(token: string) {
  const db = getDb();
  const now = Date.now();
  const stmt = db.prepare(`
    SELECT s.id, s.token, s.expires_at, u.id AS user_id, u.email
    FROM sessions s
    JOIN users u ON s.user_id = u.id
    WHERE s.token = ? AND s.expires_at > ?
    LIMIT 1
  `);
  return stmt.get(token, now) as { id: string; token: string; expires_at: number; user_id: string; email: string } | undefined;
}

export function deleteSessionByToken(token: string) {
  const db = getDb();
  db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
}

// Saved Papers
export function saveUserPaper(record: {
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
}) {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO saved_papers (id, user_id, paper_id, title, authors, year, venue, doi, url, pdf_url, category, summary, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_id, paper_id) DO UPDATE SET
      category = excluded.category,
      summary = excluded.summary
  `);
  stmt.run(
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
    record.summary,
    Date.now()
  );
}

export function getUserSavedPapers(userId: string) {
  const db = getDb();
  const stmt = db.prepare("SELECT * FROM saved_papers WHERE user_id = ? ORDER BY created_at DESC");
  return stmt.all(userId) as any[];
}

export function removeUserSavedPaper(userId: string, paperId: string) {
  const db = getDb();
  db.prepare("DELETE FROM saved_papers WHERE user_id = ? AND paper_id = ?").run(userId, paperId);
}

// Saved Datasets
export function saveUserDataset(record: {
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
}) {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO saved_datasets (id, user_id, dataset_id, name, description, source, data_type, ml_task, url, download_url, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_id, dataset_id) DO UPDATE SET
      name = excluded.name,
      description = excluded.description
  `);
  stmt.run(
    record.id,
    record.userId,
    record.datasetId,
    record.name,
    record.description,
    record.source,
    record.dataType,
    record.mlTask,
    record.url,
    record.downloadUrl,
    Date.now()
  );
}

export function getUserSavedDatasets(userId: string) {
  const db = getDb();
  const stmt = db.prepare("SELECT * FROM saved_datasets WHERE user_id = ? ORDER BY created_at DESC");
  return stmt.all(userId) as any[];
}

export function removeUserSavedDataset(userId: string, datasetId: string) {
  const db = getDb();
  db.prepare("DELETE FROM saved_datasets WHERE user_id = ? AND dataset_id = ?").run(userId, datasetId);
}

// Search History
export function recordSearchHistory(
  id: string,
  userId: string,
  searchType: "paper" | "dataset",
  query: string,
  resultCount: number,
  categories: string[]
) {
  const db = getDb();
  const stmt = db.prepare("INSERT INTO search_history (id, user_id, search_type, query, result_count, categories, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)");
  stmt.run(id, userId, searchType, query, resultCount, JSON.stringify(categories), Date.now());
}

export function getUserSearchHistory(userId: string, searchType?: "paper" | "dataset", limit = 20) {
  const db = getDb();
  let query = "SELECT * FROM search_history WHERE user_id = ?";
  const params: any[] = [userId];

  if (searchType) {
    query += " AND search_type = ?";
    params.push(searchType);
  }
  query += " ORDER BY created_at DESC LIMIT ?";
  params.push(limit);

  const stmt = db.prepare(query);
  const rows = stmt.all(...params) as any[];
  return rows.map((r) => ({
    ...r,
    categories: JSON.parse(r.categories || "[]"),
  }));
}

export function deleteHistoryItem(userId: string, historyId: string) {
  const db = getDb();
  db.prepare("DELETE FROM search_history WHERE id = ? AND user_id = ?").run(historyId, userId);
}

export function clearUserHistory(userId: string) {
  const db = getDb();
  db.prepare("DELETE FROM search_history WHERE user_id = ?").run(userId);
}

// Summary Cache
export function getCachedPaperSummary(paperId: string) {
  const db = getDb();
  const stmt = db.prepare("SELECT * FROM paper_summaries_cache WHERE paper_id = ? LIMIT 1");
  return stmt.get(paperId) as { paper_id: string; problem: string; approach: string; findings: string; raw_summary: string; created_at: number } | undefined;
}

export function setCachedPaperSummary(paperId: string, problem: string, approach: string, findings: string, rawSummary = "") {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO paper_summaries_cache (paper_id, problem, approach, findings, raw_summary, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(paper_id) DO UPDATE SET
      problem = excluded.problem,
      approach = excluded.approach,
      findings = excluded.findings,
      raw_summary = excluded.raw_summary
  `);
  stmt.run(paperId, problem, approach, findings, rawSummary, Date.now());
}

// Page Details Cache
export function getCachedPaperDetails(paperId: string) {
  const db = getDb();
  const stmt = db.prepare("SELECT * FROM paper_details_cache WHERE paper_id = ? LIMIT 1");
  return stmt.get(paperId) as { paper_id: string; full_data: string; created_at: number } | undefined;
}

export function setCachedPaperDetails(paperId: string, fullData: string) {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO paper_details_cache (paper_id, full_data, created_at)
    VALUES (?, ?, ?)
    ON CONFLICT(paper_id) DO UPDATE SET
      full_data = excluded.full_data
  `);
  stmt.run(paperId, fullData, Date.now());
}
