import { Router } from "express";
import db from "../db.js";
import type { SeriesPayload, TimerSeries } from "@timer/shared";

const router = Router();

// GET /api/series — list all series (without timers)
router.get("/", (_req, res) => {
  const rows = db.prepare("SELECT id, name, created_at AS createdAt, updated_at AS updatedAt FROM series ORDER BY updated_at DESC").all();
  res.json(rows);
});

// GET /api/series/:id — single series with timers
router.get("/:id", (req, res) => {
  const series = db
    .prepare("SELECT id, name, created_at AS createdAt, updated_at AS updatedAt FROM series WHERE id = ?")
    .get(req.params.id) as TimerSeries | undefined;

  if (!series) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  series.timers = db
    .prepare("SELECT id, series_id AS seriesId, duration_seconds AS durationSeconds, position, label FROM timer_items WHERE series_id = ? ORDER BY position")
    .all(series.id) as TimerSeries["timers"];

  res.json(series);
});

// POST /api/series — create
router.post("/", (req, res) => {
  const { name, timers } = req.body as SeriesPayload;

  const insertSeries = db.prepare("INSERT INTO series (name) VALUES (?)");
  const insertTimer = db.prepare("INSERT INTO timer_items (series_id, duration_seconds, position, label) VALUES (?, ?, ?, ?)");

  const create = db.transaction(() => {
    const result = insertSeries.run(name);
    const seriesId = result.lastInsertRowid as number;

    timers.forEach((t, i) => {
      insertTimer.run(seriesId, t.durationSeconds, i, t.label || "");
    });

    return seriesId;
  });

  const seriesId = create();

  const series = db
    .prepare("SELECT id, name, created_at AS createdAt, updated_at AS updatedAt FROM series WHERE id = ?")
    .get(seriesId) as TimerSeries;

  series.timers = db
    .prepare("SELECT id, series_id AS seriesId, duration_seconds AS durationSeconds, position, label FROM timer_items WHERE series_id = ? ORDER BY position")
    .all(seriesId) as TimerSeries["timers"];

  res.status(201).json(series);
});

// PUT /api/series/:id — update (replace timers)
router.put("/:id", (req, res) => {
  const { name, timers } = req.body as SeriesPayload;
  const { id } = req.params;

  const existing = db.prepare("SELECT id FROM series WHERE id = ?").get(id);
  if (!existing) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  const updateSeries = db.prepare("UPDATE series SET name = ?, updated_at = datetime('now') WHERE id = ?");
  const deleteTimers = db.prepare("DELETE FROM timer_items WHERE series_id = ?");
  const insertTimer = db.prepare("INSERT INTO timer_items (series_id, duration_seconds, position, label) VALUES (?, ?, ?, ?)");

  const update = db.transaction(() => {
    updateSeries.run(name, id);
    deleteTimers.run(id);
    timers.forEach((t, i) => {
      insertTimer.run(id, t.durationSeconds, i, t.label || "");
    });
  });

  update();

  const series = db
    .prepare("SELECT id, name, created_at AS createdAt, updated_at AS updatedAt FROM series WHERE id = ?")
    .get(id) as TimerSeries;

  series.timers = db
    .prepare("SELECT id, series_id AS seriesId, duration_seconds AS durationSeconds, position, label FROM timer_items WHERE series_id = ? ORDER BY position")
    .all(id) as TimerSeries["timers"];

  res.json(series);
});

// DELETE /api/series/:id
router.delete("/:id", (req, res) => {
  const result = db.prepare("DELETE FROM series WHERE id = ?").run(req.params.id);
  if (result.changes === 0) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.status(204).end();
});

export default router;
