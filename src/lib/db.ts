import Database from "better-sqlite3";
import path from "path";

let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!db) {
    const dbPath = path.join(process.cwd(), "examglow.db");
    db = new Database(dbPath);
    db.pragma("journal_mode = WAL");
  }
  return db;
}

function isSelectStatement(sql: string): boolean {
  const trimmed = sql.trimStart().toUpperCase();
  return (
    trimmed.startsWith("SELECT") ||
    trimmed.startsWith("WITH") ||
    trimmed.startsWith("PRAGMA")
  );
}

export async function query<T = Record<string, unknown>>(
  text: string,
  params?: unknown[]
): Promise<{ rows: T[] }> {
  const database = getDb();
  const stmt = database.prepare(text);

  if (isSelectStatement(text)) {
    const rows = params ? stmt.all(...params) : stmt.all();
    return { rows: rows as T[] };
  } else {
    // INSERT / UPDATE / DELETE — use run(), return empty rows
    params ? stmt.run(...params) : stmt.run();
    return { rows: [] };
  }
}
