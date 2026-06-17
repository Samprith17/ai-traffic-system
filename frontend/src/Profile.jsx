import { useState, useEffect } from "react";
import axios from "axios";

const PROJECT = {
  name: "AI Traffic Management System",
  version: "1.0.0",
  description: "A real-time AI-powered traffic signal management system that dynamically adjusts signal timings based on live vehicle density data across multiple lanes.",
  techStack: [
    { label: "Frontend",   value: "React 19 + Vite",        icon: "⚛️" },
    { label: "Styling",    value: "Neumorphic CSS",          icon: "🎨" },
    { label: "Backend",    value: "Node.js + Express",       icon: "🟩" },
    { label: "AI Module",  value: "Python Simulator",        icon: "🐍" },
    { label: "Charts",     value: "Chart.js + react-chartjs-2", icon: "📊" },
    { label: "HTTP",       value: "Axios",                   icon: "🔗" },
  ],
  team: [
    { name: "AI Traffic Engine",   role: "Signal Optimization",    avatar: "🤖" },
    { name: "Live Data Simulator", role: "Traffic Generator",      avatar: "🚗" },
    { name: "REST API",            role: "Data Bridge",             avatar: "🔌" },
    { name: "Dashboard UI",        role: "Monitoring & Control",   avatar: "📺" },
  ],
  lanes: ["lane1", "lane2", "lane3", "lane4"],
  startedAt: "April 2026",
  status: "Live",
};

function StatCard({ label, value, icon, color }) {
  return (
    <div className="neu-card" style={{ padding: "20px 24px", display: "flex", alignItems: "center", gap: "16px", flex: "1 1 180px" }}>
      <div className="neu-inset" style={{ width: "48px", height: "48px", borderRadius: "14px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "22px", flexShrink: 0 }}>
        {icon}
      </div>
      <div>
        <div style={{ fontSize: "22px", fontWeight: "700", color: color || "var(--text-primary)" }}>{value}</div>
        <div style={{ fontSize: "12px", color: "var(--text-secondary)", marginTop: "2px" }}>{label}</div>
      </div>
    </div>
  );
}

function Profile({ settings }) {
  const [liveStats, setLiveStats] = useState(null);
  const [uptime, setUptime]       = useState("--");

  // Pull a snapshot of live data
  useEffect(() => {
    const startTime = Date.now();
    axios.get("http://localhost:5000/traffic")
      .then(res => {
        const td = res.data.trafficData || {};
        const counts = Object.values(td).map(l => l.count || 0);
        setLiveStats({
          totalVehicles: counts.reduce((a, b) => a + b, 0),
          peakLane: Object.entries(td).sort((a, b) => (b[1].count || 0) - (a[1].count || 0))[0]?.[0]?.toUpperCase() || "--",
          activeLanes: counts.filter(c => c > 0).length,
          currentGreen: res.data.currentGreen?.toUpperCase() || "--",
        });
      })
      .catch(() => {});

    // Simple uptime counter (time since component mounted)
    const uptimeInterval = setInterval(() => {
      const secs = Math.floor((Date.now() - startTime) / 1000);
      const m = Math.floor(secs / 60);
      const s = secs % 60;
      setUptime(`${m}m ${s}s`);
    }, 1000);

    return () => clearInterval(uptimeInterval);
  }, []);

  const badge = (text, color) => (
    <span style={{
      display: "inline-block", padding: "3px 12px", borderRadius: "20px", fontSize: "11px",
      fontWeight: "700", letterSpacing: "0.5px",
      background: color || "linear-gradient(135deg, #22c55e, #16a34a)",
      color: "#fff", boxShadow: "0 2px 8px rgba(34,197,94,0.35)",
    }}>{text}</span>
  );

  const divider = <div style={{ height: "1px", background: "rgba(128,128,128,0.1)", margin: "4px 0" }} />;

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: "36px" }}>
        <h1 style={{ fontSize: "28px", margin: "0 0 5px 0" }}>Project Profile</h1>
        <p style={{ color: "var(--text-secondary)", margin: 0 }}>
          Overview of the AI Traffic Management System deployment
        </p>
      </div>

      {/* Hero card */}
      <div className="neu-card" style={{ padding: "30px", marginBottom: "28px", display: "flex", gap: "28px", alignItems: "center", flexWrap: "wrap" }}>
        <div className="neu-inset" style={{ width: "80px", height: "80px", borderRadius: "24px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "40px", flexShrink: 0 }}>
          🚦
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap", marginBottom: "8px" }}>
            <h2 style={{ margin: 0, fontSize: "22px", fontWeight: "700" }}>{PROJECT.name}</h2>
            {badge("● " + PROJECT.status)}
            {badge("v" + PROJECT.version, "linear-gradient(135deg, #3b82f6, #1d4ed8)")}
          </div>
          <p style={{ color: "var(--text-secondary)", margin: "0 0 10px 0", fontSize: "14px", lineHeight: 1.6 }}>
            {PROJECT.description}
          </p>
          <div style={{ display: "flex", gap: "20px", fontSize: "12px", color: "var(--text-secondary)" }}>
            <span>📍 {settings?.region || "Bengaluru"}</span>
            <span>🕒 Started {PROJECT.startedAt}</span>
            <span>🛣️ {PROJECT.lanes.length} Active Lanes</span>
          </div>
        </div>
      </div>

      {/* Live stats */}
      <div style={{ display: "flex", gap: "20px", flexWrap: "wrap", marginBottom: "28px" }}>
        <StatCard icon="🚗" label="Total Vehicles (now)" value={liveStats?.totalVehicles ?? "…"} color="var(--accent-blue)" />
        <StatCard icon="🏆" label="Busiest Lane"          value={liveStats?.peakLane ?? "…"}     color="var(--accent-yellow)" />
        <StatCard icon="🟢" label="Current Green"         value={liveStats?.currentGreen ?? "…"} color="var(--accent-green)" />
        <StatCard icon="⚡" label="Sim Speed"             value={settings?.simulationSpeed || "2×"} color="var(--accent-blue)" />
        <StatCard icon="🔁" label="Poll Interval"         value={`${settings?.pollInterval ?? 5}s`} color="var(--text-primary)" />
        <StatCard icon="⏱️" label="Session Uptime"        value={uptime}                           color="var(--accent-green)" />
      </div>

      {/* Two-column: Tech Stack + AI config */}
      <div style={{ display: "flex", gap: "24px", flexWrap: "wrap", marginBottom: "28px" }}>

        {/* Tech Stack */}
        <div className="neu-card" style={{ padding: "25px", flex: "1 1 260px" }}>
          <div style={{ fontSize: "18px", fontWeight: "700", marginBottom: "18px", display: "flex", alignItems: "center", gap: "8px" }}>
            🛠️ <span>Tech Stack</span>
          </div>
          {PROJECT.techStack.map((t, i) => (
            <div key={i}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0" }}>
                <span style={{ color: "var(--text-secondary)", fontSize: "13px", display: "flex", alignItems: "center", gap: "8px" }}>
                  {t.icon} {t.label}
                </span>
                <span style={{ fontWeight: "600", fontSize: "13px" }}>{t.value}</span>
              </div>
              {i < PROJECT.techStack.length - 1 && divider}
            </div>
          ))}
        </div>

        {/* AI Config */}
        <div className="neu-card" style={{ padding: "25px", flex: "1 1 260px" }}>
          <div style={{ fontSize: "18px", fontWeight: "700", marginBottom: "18px", display: "flex", alignItems: "center", gap: "8px" }}>
            🤖 <span>AI Configuration</span>
          </div>
          {[
            { label: "Algorithm",         value: settings?.aiMode || "busiest-first", icon: "⚙️" },
            { label: "Green Duration",     value: `${settings?.greenDuration ?? 10}s`,   icon: "🟢" },
            { label: "Yellow Duration",    value: `${settings?.yellowDuration ?? 2}s`,    icon: "🟡" },
            { label: "Emergency Timeout",  value: `${settings?.emergencyTimeout ?? 0.5}s`, icon: "🚨" },
            { label: "Max Vehicles",       value: `${settings?.maxVehicles ?? 25} veh/min`, icon: "🚗" },
          ].map((r, i, arr) => (
            <div key={i}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0" }}>
                <span style={{ color: "var(--text-secondary)", fontSize: "13px", display: "flex", alignItems: "center", gap: "8px" }}>
                  {r.icon} {r.label}
                </span>
                <span style={{ fontWeight: "600", fontSize: "13px" }}>{r.value}</span>
              </div>
              {i < arr.length - 1 && divider}
            </div>
          ))}
        </div>
      </div>

      {/* Components / Team */}
      <div className="neu-card" style={{ padding: "25px", marginBottom: "28px" }}>
        <div style={{ fontSize: "18px", fontWeight: "700", marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
          🧩 <span>System Components</span>
        </div>
        <div style={{ display: "flex", gap: "16px", flexWrap: "wrap" }}>
          {PROJECT.team.map((m, i) => (
            <div key={i} className="neu-inset" style={{ padding: "16px 20px", borderRadius: "16px", flex: "1 1 160px", display: "flex", flexDirection: "column", alignItems: "center", gap: "8px", textAlign: "center" }}>
              <span style={{ fontSize: "28px" }}>{m.avatar}</span>
              <div style={{ fontWeight: "600", fontSize: "14px" }}>{m.name}</div>
              <div style={{ fontSize: "11px", color: "var(--text-secondary)" }}>{m.role}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Lane overview */}
      <div className="neu-card" style={{ padding: "25px" }}>
        <div style={{ fontSize: "18px", fontWeight: "700", marginBottom: "18px", display: "flex", alignItems: "center", gap: "8px" }}>
          🛣️ <span>Lane Overview</span>
        </div>
        <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
          {PROJECT.lanes.map((lane, i) => (
            <div key={i} className="neu-inset" style={{ padding: "14px 20px", borderRadius: "12px", flex: "1 1 100px", textAlign: "center" }}>
              <div style={{ fontWeight: "700", fontSize: "16px", color: "var(--accent-blue)", marginBottom: "4px" }}>
                {lane.toUpperCase()}
              </div>
              <div style={{ fontSize: "11px", color: "var(--text-secondary)" }}>Monitored</div>
              <div style={{ marginTop: "8px", fontSize: "13px", fontWeight: "600" }}>
                {liveStats !== null
                  ? `${(liveStats.currentGreen === lane.toUpperCase()) ? "🟢 Green" : "🔴 Red"}`
                  : "…"}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default Profile;
