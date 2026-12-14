import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { nanoid } from "nanoid";

function openDatabase() {
  const path = process.env.DATABASE_PATH || "./data/url.db";
  mkdirSync(dirname(path), { recursive: true });
  const db = new Database(path);
  db.pragma("journal_mode = WAL");
  db.exec(`
    CREATE TABLE IF NOT EXISTS Url (
      id TEXT PRIMARY KEY,
      originalUrl TEXT NOT NULL,
      shortCode TEXT NOT NULL UNIQUE,
      createdAt INTEGER NOT NULL,
      visits INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS Url_createdAt ON Url(createdAt DESC);
  `);
  return {
    insert: db.prepare("INSERT INTO Url (id, originalUrl, shortCode, createdAt) VALUES (?, ?, ?, ?)"),
    latest: db.prepare<[], { id: string; shortCode: string; visits: number }>(
      "SELECT id, shortCode, visits FROM Url ORDER BY createdAt DESC, rowid DESC LIMIT 5"
    ),
    visit: db.prepare<[string], { originalUrl: string }>(
      "UPDATE Url SET visits = visits + 1 WHERE shortCode = ? RETURNING originalUrl"
    ),
  };
}

type Queries = ReturnType<typeof openDatabase>;
const globalDb = globalThis as typeof globalThis & { urlQueries?: Queries };
let cached: Queries | undefined;

function queries() {
  if (process.env.NODE_ENV === "development") {
    return (globalDb.urlQueries ??= openDatabase());
  }
  return (cached ??= openDatabase());
}

export function insertUrl(url: string) {
  queries().insert.run(nanoid(), url, nanoid(6), Date.now());
}

export function latestUrls() {
  return queries().latest.all();
}

export function visitUrl(code: string) {
  return queries().visit.get(code)?.originalUrl;
}
