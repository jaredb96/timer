import Database from "better-sqlite3";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, "..", "timer.db");

const db = new Database(dbPath);

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS series (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS timer_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    series_id INTEGER NOT NULL,
    duration_seconds INTEGER NOT NULL,
    position INTEGER NOT NULL,
    label TEXT NOT NULL DEFAULT '',
    FOREIGN KEY (series_id) REFERENCES series(id) ON DELETE CASCADE
  );
`);

// Seed default series
const seedSeries = [
  {
    name: "FLOW STATE",
    timers: [
      { duration: 5 * 60, label: "Focus" },
      { duration: 2 * 60 + 30, label: "Break" },
      { duration: 7 * 60, label: "Focus" },
      { duration: 3 * 60 + 30, label: "Break" },
      { duration: 10 * 60, label: "Focus" },
      { duration: 5 * 60, label: "Break" },
      { duration: 12 * 60, label: "Focus" },
      { duration: 6 * 60, label: "Break" },
      { duration: 15 * 60, label: "Focus" },
    ],
  },
  {
    name: "CHESS TACTICS",
    timers: [
      { duration: 2 * 60 + 30, label: "Focus" },
      { duration: 1 * 60 + 15, label: "Break" },
      { duration: 5 * 60, label: "Focus" },
      { duration: 2 * 60 + 30, label: "Break" },
      { duration: 7 * 60, label: "Focus" },
      { duration: 3 * 60 + 30, label: "Break" },
      { duration: 10 * 60, label: "Focus" },
    ],
  },
  {
    name: "READING",
    timers: [
      { duration: 5 * 60, label: "Read" },
      { duration: 2 * 60 + 30, label: "Break" },
      { duration: 5 * 60, label: "Read" },
      { duration: 2 * 60 + 30, label: "Break" },
      { duration: 10 * 60, label: "Read" },
      { duration: 5 * 60, label: "Break" },
      { duration: 10 * 60, label: "Read" },
      { duration: 5 * 60, label: "Break" },
      { duration: 5 * 60, label: "Read" },
      { duration: 2 * 60 + 30, label: "Break" },
      { duration: 5 * 60, label: "Read" },
      { duration: 2 * 60 + 30, label: "Break" },
      { duration: 10 * 60, label: "Read" },
      { duration: 5 * 60, label: "Break" },
      { duration: 10 * 60, label: "Read" },
    ],
  },
  {
    name: "ABS",
    timers: [
      { duration: 60, label: "Work" },
      { duration: 20, label: "Rest" },
      { duration: 60, label: "Work" },
      { duration: 20, label: "Rest" },
      { duration: 60, label: "Work" },
      { duration: 20, label: "Rest" },
      { duration: 60, label: "Work" },
      { duration: 20, label: "Rest" },
      { duration: 60, label: "Work" },
      { duration: 20, label: "Rest" },
      { duration: 60, label: "Work" },
    ],
  },
];

const insertSeries = db.prepare("INSERT INTO series (name) VALUES (?)");
const insertTimer = db.prepare(
  "INSERT INTO timer_items (series_id, duration_seconds, position, label) VALUES (?, ?, ?, ?)"
);
const findSeries = db.prepare("SELECT id FROM series WHERE name = ?");

const seed = db.transaction(() => {
  for (const series of seedSeries) {
    if (findSeries.get(series.name)) continue;
    const { lastInsertRowid } = insertSeries.run(series.name);
    for (let i = 0; i < series.timers.length; i++) {
      insertTimer.run(lastInsertRowid, series.timers[i].duration, i, series.timers[i].label);
    }
  }
});

seed();

export default db;
