const Database = require("better-sqlite3");
const path = require("path");

// Database file lives next to server.js
const db = new Database(path.join(__dirname, "traffic.db"));

// Performance: WAL mode for concurrent reads while writing
db.pragma("journal_mode = WAL");

// ─── Schema ────────────────────────────────────────────────
db.exec(`
  CREATE TABLE IF NOT EXISTS traffic_snapshots (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    lane      TEXT    NOT NULL,
    count     INTEGER NOT NULL,
    ts        DATETIME DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
  );

  CREATE TABLE IF NOT EXISTS emergency_events (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    lane      TEXT    NOT NULL,
    ts        DATETIME DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
  );

  CREATE TABLE IF NOT EXISTS signal_changes (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    lane      TEXT    NOT NULL,
    state     TEXT    NOT NULL,
    ts        DATETIME DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
  );

  CREATE TABLE IF NOT EXISTS app_settings (
    key       TEXT PRIMARY KEY,
    value     TEXT NOT NULL,
    updated_at DATETIME DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
  );
`);

// ─── Prepared statements ───────────────────────────────────
const stmts = {
  insertSnapshot:    db.prepare("INSERT INTO traffic_snapshots (lane, count) VALUES (?, ?)"),
  insertEmergency:   db.prepare("INSERT INTO emergency_events  (lane)        VALUES (?)"),
  insertSignal:      db.prepare("INSERT INTO signal_changes    (lane, state)  VALUES (?, ?)"),
  upsertSetting:     db.prepare(`
    INSERT INTO app_settings (key, value, updated_at)
    VALUES (?, ?, strftime('%Y-%m-%dT%H:%M:%SZ','now'))
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
  `),
  getSetting:        db.prepare("SELECT value FROM app_settings WHERE key = ?"),
  getAllSettings:    db.prepare("SELECT key, value FROM app_settings"),
};

// ─── Public API ────────────────────────────────────────────
module.exports = {

  // Write helpers
  insertSnapshot:  (lane, count)  => stmts.insertSnapshot.run(lane, count),
  insertEmergency: (lane)         => stmts.insertEmergency.run(lane),
  insertSignal:    (lane, state)  => stmts.insertSignal.run(lane, state),

  // Traffic history  — optionally filter by lane
  getTrafficHistory(lane, limit = 200) {
    if (lane) {
      return db.prepare(
        "SELECT id, lane, count, ts FROM traffic_snapshots WHERE lane = ? ORDER BY ts DESC LIMIT ?"
      ).all(lane, limit);
    }
    return db.prepare(
      "SELECT id, lane, count, ts FROM traffic_snapshots ORDER BY ts DESC LIMIT ?"
    ).all(limit);
  },

  // Aggregate per-lane stats (avg, peak, total records)
  getLaneStats() {
    return db.prepare(`
      SELECT
        lane,
        COUNT(*)            AS total,
        ROUND(AVG(count),1) AS avg_count,
        MAX(count)          AS peak_count,
        MIN(ts)             AS first_seen,
        MAX(ts)             AS last_seen
      FROM traffic_snapshots
      GROUP BY lane
    `).all();
  },

  // Emergency history
  getEmergencyHistory(limit = 50) {
    return db.prepare(
      "SELECT * FROM emergency_events ORDER BY ts DESC LIMIT ?"
    ).all(limit);
  },

  // Signal change history
  getSignalHistory(limit = 100) {
    return db.prepare(
      "SELECT * FROM signal_changes ORDER BY ts DESC LIMIT ?"
    ).all(limit);
  },

  // Settings persistence
  saveSetting(key, value) {
    stmts.upsertSetting.run(key, JSON.stringify(value));
  },

  loadSetting(key, fallback = null) {
    const row = stmts.getSetting.get(key);
    return row ? JSON.parse(row.value) : fallback;
  },

  loadAllSettings() {
    return stmts.getAllSettings.all().reduce(
      (acc, r) => ({ ...acc, [r.key]: JSON.parse(r.value) }),
      {}
    );
  },
};
