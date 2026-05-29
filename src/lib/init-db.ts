import Database from "better-sqlite3";
import fs from "fs";
import path from "path";

// Always use the root examglow.db — matches DATABASE_URL=sqlite:./examglow.db
const schemaPath = path.join(process.cwd(), "src/db/schema.sql");
const dbPath = path.join(process.cwd(), "examglow.db");

export function initializeDatabase() {
  console.log("DB path:", dbPath);
  console.log("Schema exists:", fs.existsSync(schemaPath));

  const db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  const schema = fs.readFileSync(schemaPath, "utf-8");
  db.exec(schema);
  console.log("✅ Schema applied to", dbPath);
  db.close();
}

if (import.meta.url === `file://${process.argv[1]}`) {
  initializeDatabase();
}
