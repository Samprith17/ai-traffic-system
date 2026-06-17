const express = require("express");
const cors    = require("cors");
const db      = require("./db");

const app = express();
app.use(cors());
app.use(express.json());

// ─── Load persisted settings on startup ───────────────────
const savedCfg = db.loadSetting("signalConfig") || {};

let cfg = {
  greenDuration:    savedCfg.greenDuration    ?? 10000,
  yellowDuration:   savedCfg.yellowDuration   ?? 2000,
  emergencyTimeout: savedCfg.emergencyTimeout ?? 30,   // seconds — long enough to see in UI
  aiMode:           savedCfg.aiMode           ?? "busiest-first",
  maxVehicles:      savedCfg.maxVehicles       ?? 25,
  simulationSpeed:  savedCfg.simulationSpeed  ?? "2x",
};

console.log("⚙️  Loaded settings:", cfg);

// ─── Runtime state ─────────────────────────────────────────
let trafficData   = {};
let emergencyLane = null;
let emergencyTimer = null;

const laneOrder   = ["lane1", "lane2", "lane3", "lane4"];
let currentIndex  = 0;
let currentGreen  = laneOrder[currentIndex];
let signalState   = "green";

// ─── POST /traffic — receive AI traffic data ───────────────
app.post("/traffic", (req, res) => {
  const { lane, count } = req.body;
  if (!lane) return res.status(400).send("Missing lane");

  trafficData[lane] = { count, time: new Date() };
  console.log(lane, trafficData[lane]);

  // Persist snapshot to DB
  db.insertSnapshot(lane, count);

  res.send("Received");
});

// ─── POST /emergency ───────────────────────────────────────
app.post("/emergency", (req, res) => {
  const { lane } = req.body;
  if (!lane) return res.status(400).send("Missing lane");

  emergencyLane = lane;

  // Immediately force the signal loop state so GET /traffic reflects it right away
  currentGreen = lane;
  signalState  = "green";
  db.insertSignal(lane, "green");

  console.log("🚨 Emergency override → ", lane, `(expires in ${cfg.emergencyTimeout}s)`);

  // Persist to DB
  db.insertEmergency(lane);

  // Clear any previous emergency timer
  if (emergencyTimer) clearTimeout(emergencyTimer);
  emergencyTimer = setTimeout(() => {
    console.log("✅ Emergency cleared for", lane);
    emergencyLane = null;
    // Let the signal loop pick the next lane naturally on its next tick
  }, cfg.emergencyTimeout * 1000);

  res.json({ ok: true, lane, expiresIn: cfg.emergencyTimeout });
});

// ─── GET /traffic — current state ─────────────────────────
app.get("/traffic", (req, res) => {
  res.json({
    trafficData,
    currentGreen,          // already updated to emergencyLane when override fires
    signalState,
    emergency: emergencyLane ? { lane: emergencyLane } : null,
  });
});

// ─── GET/PATCH /settings ──────────────────────────────────
app.get("/settings", (req, res) => {
  res.json({
    greenDuration:    cfg.greenDuration / 1000,
    yellowDuration:   cfg.yellowDuration / 1000,
    emergencyTimeout: cfg.emergencyTimeout,
    aiMode:           cfg.aiMode,
    maxVehicles:      cfg.maxVehicles,
    simulationSpeed:  cfg.simulationSpeed,
  });
});

app.patch("/settings", (req, res) => {
  const { greenDuration, yellowDuration, emergencyTimeout, aiMode, maxVehicles, simulationSpeed } = req.body;
  if (greenDuration    != null) cfg.greenDuration    = greenDuration * 1000;
  if (yellowDuration   != null) cfg.yellowDuration   = yellowDuration * 1000;
  if (emergencyTimeout != null) cfg.emergencyTimeout = emergencyTimeout;
  if (aiMode           != null) cfg.aiMode           = aiMode;
  if (maxVehicles      != null) cfg.maxVehicles      = maxVehicles;
  if (simulationSpeed  != null) cfg.simulationSpeed  = simulationSpeed;

  // Persist settings to DB
  db.saveSetting("signalConfig", {
    greenDuration:    cfg.greenDuration,
    yellowDuration:   cfg.yellowDuration,
    emergencyTimeout: cfg.emergencyTimeout,
    aiMode:           cfg.aiMode,
    maxVehicles:      cfg.maxVehicles,
    simulationSpeed:  cfg.simulationSpeed,
  });

  console.log("⚙️  Settings updated & saved:", cfg);
  res.json({ ok: true });
});

// ─── GET /history/traffic ──────────────────────────────────
// Query params: ?lane=lane1&limit=200
app.get("/history/traffic", (req, res) => {
  const { lane, limit } = req.query;
  const rows = db.getTrafficHistory(lane || null, parseInt(limit) || 200);
  res.json(rows);
});

// ─── GET /history/stats ────────────────────────────────────
app.get("/history/stats", (req, res) => {
  res.json(db.getLaneStats());
});

// ─── GET /history/emergencies ──────────────────────────────
app.get("/history/emergencies", (req, res) => {
  const { limit } = req.query;
  res.json(db.getEmergencyHistory(parseInt(limit) || 50));
});

// ─── GET /history/signals ──────────────────────────────────
app.get("/history/signals", (req, res) => {
  const { limit } = req.query;
  res.json(db.getSignalHistory(parseInt(limit) || 100));
});

// ─── AI lane selection ─────────────────────────────────────
function pickNextLane() {
  const others = laneOrder.filter(l => l !== currentGreen);

  if (cfg.aiMode === "round-robin") {
    currentIndex = (currentIndex + 1) % laneOrder.length;
    return laneOrder[currentIndex];
  }

  if (cfg.aiMode === "weighted") {
    const total = others.reduce((s, l) => s + ((trafficData[l]?.count) || 1), 0);
    let r = Math.random() * total;
    for (const lane of others) {
      r -= (trafficData[lane]?.count || 1);
      if (r <= 0) return lane;
    }
    return others[others.length - 1];
  }

  // busiest-first (default)
  let busiest = others[0], maxCount = -1;
  for (const lane of others) {
    const count = trafficData[lane]?.count || 0;
    if (count > maxCount) { maxCount = count; busiest = lane; }
  }
  console.log(`🤖 AI pick → ${busiest} (${maxCount} veh/min) [${cfg.aiMode}]`);
  return busiest;
}

// ─── Signal loop ───────────────────────────────────────────
function advanceSignal() {
  // While an emergency is active, hold the loop and check again soon.
  // The emergency POST already set currentGreen + signalState correctly.
  if (emergencyLane) {
    setTimeout(advanceSignal, 1000);  // poll every 1s so we resume quickly after it clears
    return;
  }

  if (signalState === "green") {
    signalState = "yellow";
    db.insertSignal(currentGreen, "yellow");
    console.log("STATE:", currentGreen, signalState);
    setTimeout(advanceSignal, cfg.yellowDuration);
  } else {
    signalState = "green";
    currentGreen = pickNextLane();
    db.insertSignal(currentGreen, "green");
    console.log("STATE:", currentGreen, signalState);
    setTimeout(advanceSignal, cfg.greenDuration);
  }
}

setTimeout(advanceSignal, cfg.greenDuration);

// ─── Start server ──────────────────────────────────────────
app.listen(5000, () => console.log("🚦 Server running on port 5000 | DB: traffic.db"));