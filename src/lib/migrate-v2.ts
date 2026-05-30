/**
 * Migration v2 — adds SRS columns, syllabus progress table, past paper attempts table
 */
import Database from "better-sqlite3";
import path from "path";

const db = new Database(path.join(process.cwd(), "examglow.db"));
db.pragma("journal_mode = WAL");

const migrations = [
  // SRS fields on flashcard progress
  "ALTER TABLE user_flashcard_progress ADD COLUMN interval_days INTEGER DEFAULT 1",
  "ALTER TABLE user_flashcard_progress ADD COLUMN ease_factor REAL DEFAULT 2.5",
  "ALTER TABLE user_flashcard_progress ADD COLUMN due_date TEXT DEFAULT (date('now'))",
  // Syllabus progress table
  `CREATE TABLE IF NOT EXISTS user_syllabus_progress (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    subject_id TEXT NOT NULL,
    objective_id TEXT NOT NULL,
    completed INTEGER DEFAULT 0,
    completed_at INTEGER,
    created_at INTEGER DEFAULT (strftime('%s', 'now')),
    UNIQUE(user_id, subject_id, objective_id)
  )`,
  // Past paper attempts table
  `CREATE TABLE IF NOT EXISTS user_past_paper_attempts (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    paper_code TEXT NOT NULL,
    paper_type TEXT NOT NULL,
    subject TEXT NOT NULL,
    session TEXT NOT NULL,
    year TEXT NOT NULL,
    attempted_at INTEGER DEFAULT (strftime('%s', 'now'))
  )`,
  // user_quiz_attempts (may be missing)
  `CREATE TABLE IF NOT EXISTS user_quiz_attempts (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    quiz_set_id TEXT NOT NULL REFERENCES quiz_sets(id) ON DELETE CASCADE,
    score INTEGER NOT NULL,
    total INTEGER NOT NULL,
    time_taken_seconds INTEGER,
    answers TEXT,
    created_at INTEGER DEFAULT (strftime('%s', 'now'))
  )`,
];

for (const sql of migrations) {
  try {
    db.prepare(sql).run();
    const preview = sql.trim().slice(0, 60).replace(/\n/g, " ");
    console.log(`✅ ${preview}…`);
  } catch (e: any) {
    if (e.message?.includes("duplicate column") || e.message?.includes("already exists")) {
      console.log(`⏭  Already exists: ${sql.trim().slice(0, 50)}…`);
    } else {
      console.warn(`⚠️  ${e.message}`);
    }
  }
}

db.close();
console.log("\n✅ Migration v2 complete.");
