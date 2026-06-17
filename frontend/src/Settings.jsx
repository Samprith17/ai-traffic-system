import { useState, useEffect } from "react";
import axios from "axios";

function Settings({ settings, onSettingsChange }) {
  const [saved, setSaved] = useState(false);
  const [backendStatus, setBackendStatus] = useState(null); // null | 'ok' | 'error'

  // Backend settings keys — changes get PATCHed to the server
  const BACKEND_KEYS = ["greenDuration", "yellowDuration", "emergencyTimeout", "aiMode", "maxVehicles", "simulationSpeed"];

  const update = (key, value) => {
    onSettingsChange(prev => ({ ...prev, [key]: value }));
    setSaved(false);

    // Dark mode → DOM
    if (key === "darkMode") {
      document.body.setAttribute("data-theme", value ? "dark" : "light");
    }

    // Sound alerts → localStorage (read by emergencySound.js)
    if (key === "soundAlerts") {
      localStorage.setItem("soundAlerts", value ? "true" : "false");
    }

    // Backend-controlled settings → PATCH /settings
    if (BACKEND_KEYS.includes(key)) {
      setBackendStatus(null);
      axios.patch("http://localhost:5000/settings", { [key]: value })
        .then(() => setBackendStatus("ok"))
        .catch(() => setBackendStatus("error"));
    }
  };

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleReset = () => {
    const defaults = {
      greenDuration: 10, yellowDuration: 2, pollInterval: 5,
      simulationSpeed: "2x", maxVehicles: 25, emergencyTimeout: 0.5,
      lanes: ["lane1", "lane2", "lane3", "lane4"],
      region: "Bengaluru", aiMode: "busiest-first",
      darkMode: false, notifications: true,
      soundAlerts: true,
    };
    onSettingsChange(defaults);
    document.body.setAttribute("data-theme", "light");
    localStorage.setItem("soundAlerts", "true");
    axios.patch("http://localhost:5000/settings", {
      greenDuration: 10, yellowDuration: 2, emergencyTimeout: 0.5,
      aiMode: "busiest-first", maxVehicles: 25, simulationSpeed: "2x",
    }).catch(() => {});
    setSaved(false);
    setBackendStatus(null);
  };

  // ─── Styles ──────────────────────────────────────────────
  const sectionStyle = { marginBottom: "30px" };

  const sectionTitle = {
    fontSize: "18px", fontWeight: "700", marginBottom: "18px",
    color: "var(--text-primary)", display: "flex", alignItems: "center", gap: "10px",
  };

  const rowStyle = {
    display: "flex", justifyContent: "space-between", alignItems: "center",
    padding: "14px 0", borderBottom: "1px solid rgba(128,128,128,0.1)",
  };

  const labelStyle = { fontSize: "14px", color: "var(--text-secondary)", fontWeight: "500" };
  const subLabel    = { fontSize: "11px", color: "var(--text-secondary)", opacity: 0.6, marginTop: "3px" };

  const inputStyle = {
    background: "var(--bg-base)", border: "none", borderRadius: "10px",
    padding: "8px 14px", color: "var(--text-primary)", fontSize: "14px",
    fontWeight: "600", width: "90px", textAlign: "center",
    boxShadow: "inset 3px 3px 6px var(--shadow-dark), inset -3px -3px 6px var(--shadow-light)",
  };

  const selectStyle = {
    ...inputStyle, width: "160px", cursor: "pointer",
    appearance: "none", textAlign: "left", padding: "8px 12px",
  };

  const textInputStyle = { ...inputStyle, width: "150px", textAlign: "left" };

  const toggleStyle = (on) => ({
    width: "48px", height: "26px", borderRadius: "13px",
    background: on ? "linear-gradient(135deg, #1a73e8, #0d47a1)" : "var(--bg-base)",
    boxShadow: on ? "0 2px 8px rgba(26,115,232,0.4)" : "inset 3px 3px 6px var(--shadow-dark), inset -3px -3px 6px var(--shadow-light)",
    position: "relative", cursor: "pointer", transition: "all 0.3s ease",
    border: "none", padding: 0, flexShrink: 0,
  });

  const toggleDot = (on) => ({
    width: "20px", height: "20px", borderRadius: "50%", background: "#fff",
    position: "absolute", top: "3px", left: on ? "25px" : "3px",
    transition: "left 0.3s ease", boxShadow: "0 1px 4px rgba(0,0,0,0.3)",
  });

  if (!settings) return null;

  return (
    <div>
      <div style={{ marginBottom: "40px", display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        <div>
          <h1 style={{ fontSize: "28px", margin: "0 0 5px 0" }}>Settings</h1>
          <p style={{ color: "var(--text-secondary)", margin: 0 }}>
            Configure AI Traffic Management System parameters
          </p>
        </div>
        {backendStatus === "ok" && (
          <span style={{ fontSize: "12px", color: "var(--accent-green)", display: "flex", alignItems: "center", gap: "5px" }}>
            <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "var(--accent-green)", display: "inline-block" }} />
            Synced to server
          </span>
        )}
        {backendStatus === "error" && (
          <span style={{ fontSize: "12px", color: "var(--accent-red)" }}>⚠ Server not connected</span>
        )}
      </div>

      {/* ── Signal Timing ───────────────────────────────────── */}
      <div className="neu-card" style={{ padding: "25px", ...sectionStyle }}>
        <div style={sectionTitle}>🚦 <span>Signal Timing</span></div>

        <div style={rowStyle}>
          <div>
            <div style={labelStyle}>Green Duration</div>
            <div style={subLabel}>How long each green signal lasts (seconds)</div>
          </div>
          <input
            type="number" style={inputStyle} min={3} max={60}
            value={settings.greenDuration}
            onChange={(e) => update("greenDuration", Number(e.target.value))}
          />
        </div>

        <div style={rowStyle}>
          <div>
            <div style={labelStyle}>Yellow Duration</div>
            <div style={subLabel}>Transition warning time (seconds)</div>
          </div>
          <input
            type="number" style={inputStyle} min={1} max={10}
            value={settings.yellowDuration}
            onChange={(e) => update("yellowDuration", Number(e.target.value))}
          />
        </div>

        <div style={{ ...rowStyle, borderBottom: "none" }}>
          <div>
            <div style={labelStyle}>Emergency Override Duration</div>
            <div style={subLabel}>How long emergency green stays active (seconds)</div>
          </div>
          <input
            type="number" style={inputStyle} step={0.5} min={0.5} max={30}
            value={settings.emergencyTimeout}
            onChange={(e) => update("emergencyTimeout", Number(e.target.value))}
          />
        </div>
      </div>

      {/* ── Simulation ──────────────────────────────────────── */}
      <div className="neu-card" style={{ padding: "25px", ...sectionStyle }}>
        <div style={sectionTitle}>⚡ <span>Simulation</span></div>

        <div style={rowStyle}>
          <div>
            <div style={labelStyle}>Simulation Speed</div>
            <div style={subLabel}>Playback speed multiplier (display label)</div>
          </div>
          <select
            style={selectStyle} value={settings.simulationSpeed}
            onChange={(e) => update("simulationSpeed", e.target.value)}
          >
            <option value="1x">1× Real-time</option>
            <option value="2x">2× Speed</option>
            <option value="4x">4× Speed</option>
          </select>
        </div>

        <div style={rowStyle}>
          <div>
            <div style={labelStyle}>Poll Interval</div>
            <div style={subLabel}>How often the dashboard fetches new data (seconds)</div>
          </div>
          <input
            type="number" style={inputStyle} min={1} max={30}
            value={settings.pollInterval}
            onChange={(e) => update("pollInterval", Number(e.target.value))}
          />
        </div>

        <div style={{ ...rowStyle, borderBottom: "none" }}>
          <div>
            <div style={labelStyle}>Max Vehicles / Lane</div>
            <div style={subLabel}>Upper bound for simulated vehicle count</div>
          </div>
          <input
            type="number" style={inputStyle} min={5} max={100}
            value={settings.maxVehicles}
            onChange={(e) => update("maxVehicles", Number(e.target.value))}
          />
        </div>
      </div>

      {/* ── AI Configuration ─────────────────────────────────── */}
      <div className="neu-card" style={{ padding: "25px", ...sectionStyle }}>
        <div style={sectionTitle}>🤖 <span>AI Configuration</span></div>

        <div style={rowStyle}>
          <div>
            <div style={labelStyle}>Signal Selection Algorithm</div>
            <div style={subLabel}>How the AI picks the next green lane</div>
          </div>
          <select
            style={selectStyle} value={settings.aiMode}
            onChange={(e) => update("aiMode", e.target.value)}
          >
            <option value="busiest-first">Busiest First</option>
            <option value="round-robin">Round Robin</option>
            <option value="weighted">Weighted Random</option>
          </select>
        </div>

        <div style={{ ...rowStyle, borderBottom: "none" }}>
          <div>
            <div style={labelStyle}>Active Lanes</div>
            <div style={subLabel}>Number of lanes being monitored</div>
          </div>
          <span style={{ ...inputStyle, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
            {settings.lanes?.length ?? 4}
          </span>
        </div>
      </div>

      {/* ── Preferences ─────────────────────────────────────── */}
      <div className="neu-card" style={{ padding: "25px", ...sectionStyle }}>
        <div style={sectionTitle}>🎛️ <span>Preferences</span></div>

        <div style={rowStyle}>
          <div>
            <div style={labelStyle}>Region</div>
            <div style={subLabel}>Shown in sidebar — deployment city / area</div>
          </div>
          <input
            type="text" style={textInputStyle}
            value={settings.region}
            onChange={(e) => update("region", e.target.value)}
          />
        </div>

        <div style={rowStyle}>
          <div>
            <div style={labelStyle}>Dark Mode</div>
            <div style={subLabel}>Switch between dark and light theme</div>
          </div>
          <button style={toggleStyle(settings.darkMode)} onClick={() => update("darkMode", !settings.darkMode)}>
            <div style={toggleDot(settings.darkMode)} />
          </button>
        </div>

        <div style={rowStyle}>
          <div>
            <div style={labelStyle}>Notifications</div>
            <div style={subLabel}>Show emergency and status alerts in dashboard</div>
          </div>
          <button style={toggleStyle(settings.notifications)} onClick={() => update("notifications", !settings.notifications)}>
            <div style={toggleDot(settings.notifications)} />
          </button>
        </div>

        <div style={{ ...rowStyle, borderBottom: "none" }}>
          <div>
            <div style={labelStyle}>Sound Alerts</div>
            <div style={subLabel}>Play siren when Emergency Override is pressed</div>
          </div>
          <button style={toggleStyle(settings.soundAlerts)} onClick={() => update("soundAlerts", !settings.soundAlerts)}>
            <div style={toggleDot(settings.soundAlerts)} />
          </button>
        </div>
      </div>

      {/* ── Action Buttons ───────────────────────────────────── */}
      <div style={{ display: "flex", gap: "15px", justifyContent: "flex-end", marginTop: "10px" }}>
        <button
          className="neu-button"
          onClick={handleReset}
          style={{ padding: "12px 30px", color: "var(--text-secondary)", fontSize: "14px" }}
        >
          Reset Defaults
        </button>
        <button
          className="neu-button"
          onClick={handleSave}
          style={{
            padding: "12px 30px",
            background: saved ? "linear-gradient(135deg, #34a853, #1e8e3e)" : "linear-gradient(135deg, #1a73e8, #0d47a1)",
            color: "#fff", fontSize: "14px", fontWeight: "600",
            border: "none", boxShadow: "0 4px 15px rgba(26,115,232,0.3)",
          }}
        >
          {saved ? "✓ Saved" : "Save Settings"}
        </button>
      </div>
    </div>
  );
}

export default Settings;
