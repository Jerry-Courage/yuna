/**
 * Safe migration — adds columns that may be missing from an existing DB.
 * Safe to run multiple times (uses IF NOT EXISTS / try-catch per statement).
 */
import Database from "better-sqlite3";
import path from "path";

const dbPath = path.join(process.cwd(), "examglow.db");

const db = new Database(dbPath);
db.pragma("journal_mode = WAL");

const migrations = [
  `ALTER TABLE flashcard_decks ADD COLUMN image_url TEXT`,
  `ALTER TABLE quiz_sets ADD COLUMN image_url TEXT`,
  `ALTER TABLE quiz_questions ADD COLUMN image_url TEXT`,
];

for (const sql of migrations) {
  try {
    db.prepare(sql).run();
    console.log(`✅ ${sql}`);
  } catch (e: any) {
    if (e.message?.includes("duplicate column")) {
      console.log(`⏭  Already exists: ${sql}`);
    } else {
      console.warn(`⚠️  ${sql}\n   ${e.message}`);
    }
  }
}

db.close();
console.log("Migration complete.");
