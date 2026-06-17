import { useEffect, useState } from "react";
import axios from "axios";
import Analytics from "./Analytics";
import Settings from "./Settings";
import Profile from "./Profile";
import { playEmergencySiren } from "./emergencySound";

const MAX_HISTORY = 30; // keep last 30 snapshots (~2.5 min of data at 5s intervals)

function Dashboard({ onLogout, settings, onSettingsChange }) {
  const [data, setData] = useState({});
  const [currentGreen, setCurrentGreen] = useState("");
  const [signalState, setSignalState] = useState("green");
  const [activeTab, setActiveTab] = useState("dashboard"); // 'dashboard' | 'analytics' | 'settings'
  const [history, setHistory] = useState([]); // [{time, lane1, lane2, lane3, lane4}]
  const [emergencyActive, setEmergencyActive] = useState(null); // { lane, expiresAt }
  const [emergencySecondsLeft, setEmergencySecondsLeft] = useState(0);
  const [toast, setToast] = useState(null); // { lane }

  // 🚑 Emergency function
  const sendEmergency = (lane) => {
    axios.post("http://localhost:5000/emergency", { lane })
      .then(res => {
        const expiresIn = res.data.expiresIn ?? 30;
        setEmergencyActive({ lane, expiresAt: Date.now() + expiresIn * 1000 });
        setEmergencySecondsLeft(expiresIn);
        setToast({ lane });
        setTimeout(() => setToast(null), 3000);
      })
      .catch(() => {});
    playEmergencySiren();
  };

  // ⏱ Emergency countdown ticker
  useEffect(() => {
    if (!emergencyActive) return;
    const tick = setInterval(() => {
      const left = Math.max(0, Math.round((emergencyActive.expiresAt - Date.now()) / 1000));
      setEmergencySecondsLeft(left);
      if (left <= 0) {
        setEmergencyActive(null);
        clearInterval(tick);
      }
    }, 500);
    return () => clearInterval(tick);
  }, [emergencyActive]);

  useEffect(() => {
    const pollMs = (settings?.pollInterval ?? 5) * 1000;

    const fetchTraffic = () => {
      axios.get("http://localhost:5000/traffic")
        .then(res => {
          const td = res.data.trafficData || {};
          setData(td);
          setCurrentGreen(res.data.currentGreen || "");
          setSignalState(res.data.signalState || "green");
          // Sync emergency state from server if we missed the POST response
          if (res.data.emergency && !emergencyActive) {
            // server still has an active emergency — don’t override local countdown
          }
          setHistory(prev => {
            const snap = {
              time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
              lane1: td.lane1?.count ?? 0,
              lane2: td.lane2?.count ?? 0,
              lane3: td.lane3?.count ?? 0,
              lane4: td.lane4?.count ?? 0,
            };
            const next = [...prev, snap];
            return next.length > MAX_HISTORY ? next.slice(next.length - MAX_HISTORY) : next;
          });
        })
        .catch(() => {});
    };

    fetchTraffic(); // immediate fetch on mount / interval change
    const interval = setInterval(fetchTraffic, pollMs);
    return () => clearInterval(interval);
  }, [settings?.pollInterval]);

  return (
    <div style={{ display: "flex", minHeight: "100vh", width: "100vw", margin: 0, padding: 0 }}>

      {/* Sidebar */}
      <div style={{
        width: "280px",
        display: "flex",
        flexDirection: "column",
        padding: "30px 20px",
        flexShrink: 0
      }}>
        {/* Header/Logo */}
        <div style={{ marginBottom: "40px", display: "flex", alignItems: "center", gap: "15px" }}>
          <h2 style={{ fontSize: "22px", margin: 0, fontWeight: "700", color: "var(--accent-blue)" }}>Ai Traffic Management System</h2>
        </div>

        {/* Profile Card */}
        <div className="neu-card" style={{ padding: "20px", marginBottom: "40px", display: "flex", flexDirection: "column", alignItems: "center", gap: "10px" }}>
          <div className="neu-inset" style={{ width: "60px", height: "60px", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "30px" }}>
            🚥
          </div>
          <div style={{ textAlign: "center" }}>
            <h4 style={{ margin: "0", fontSize: "16px", fontWeight: "600" }}>Live Traffic Signals</h4>
            <p style={{ margin: "5px 0 0 0", fontSize: "12px", color: "var(--text-secondary)" }}>{settings?.region || "Bengaluru"}</p>
          </div>
        </div>

        {/* Top Navigation Links */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "15px" }}>
          <div
            onClick={() => setActiveTab("dashboard")}
            className={activeTab === "dashboard" ? "neu-inset" : ""}
            style={{ padding: "15px 20px", color: activeTab === "dashboard" ? "var(--accent-blue)" : "var(--text-secondary)", fontWeight: "600", borderRadius: "15px", cursor: "pointer", transition: "all 0.2s" }}
            onMouseOver={(e) => { if (activeTab !== "dashboard") e.target.style.color = 'var(--text-primary)' }}
            onMouseOut={(e) => { if (activeTab !== "dashboard") e.target.style.color = 'var(--text-secondary)' }}
          >
            Dashboard
          </div>
          <div
            onClick={() => setActiveTab("analytics")}
            className={activeTab === "analytics" ? "neu-inset" : ""}
            style={{ padding: "15px 20px", color: activeTab === "analytics" ? "var(--accent-blue)" : "var(--text-secondary)", fontWeight: "600", cursor: "pointer", borderRadius: "15px", transition: "all 0.2s" }}
            onMouseOver={(e) => { if (activeTab !== "analytics") e.target.style.color = 'var(--text-primary)' }}
            onMouseOut={(e) => { if (activeTab !== "analytics") e.target.style.color = 'var(--text-secondary)' }}
          >
            Analytics
          </div>
          <div
            onClick={() => setActiveTab("settings")}
            className={activeTab === "settings" ? "neu-inset" : ""}
            style={{ padding: "15px 20px", color: activeTab === "settings" ? "var(--accent-blue)" : "var(--text-secondary)", fontWeight: "600", cursor: "pointer", borderRadius: "15px", transition: "all 0.2s" }}
            onMouseOver={(e) => { if (activeTab !== "settings") e.target.style.color = 'var(--text-primary)' }}
            onMouseOut={(e) => { if (activeTab !== "settings") e.target.style.color = 'var(--text-secondary)' }}
          >
            Settings
          </div>
          <div
            onClick={() => setActiveTab("profile")}
            className={activeTab === "profile" ? "neu-inset" : ""}
            style={{ padding: "15px 20px", color: activeTab === "profile" ? "var(--accent-blue)" : "var(--text-secondary)", fontWeight: "600", cursor: "pointer", borderRadius: "15px", transition: "all 0.2s" }}
            onMouseOver={(e) => { if (activeTab !== "profile") e.target.style.color = 'var(--text-primary)' }}
            onMouseOut={(e) => { if (activeTab !== "profile") e.target.style.color = 'var(--text-secondary)' }}
          >
            Profile
          </div>
        </div>

        {/* Bottom Links */}
        <div style={{ display: "flex", flexDirection: "column", gap: "15px", marginTop: "20px" }}>
          <button
            className="neu-button"
            onClick={onLogout}
            style={{ padding: "15px 20px", display: "flex", alignItems: "center", justifyContent: "center", gap: "10px", color: "var(--text-secondary)", width: "100%" }}
          >
            <span>Log Out</span>
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div style={{ flex: 1, padding: "40px", overflowY: "auto" }}>

        {activeTab === "analytics" ? (
          <Analytics history={history} />
        ) : activeTab === "settings" ? (
          <Settings settings={settings} onSettingsChange={onSettingsChange} />
        ) : activeTab === "profile" ? (
          <Profile settings={settings} />
        ) : (
          <>
            <div style={{ marginBottom: "40px" }}>
              <h1 style={{ fontSize: "28px", margin: "0 0 5px 0" }}>System Analytics</h1>
              <p style={{ color: "var(--text-secondary)", margin: 0 }}>Global performance metrics for Central District</p>
            </div>

            {/* 🚨 Emergency Override */}
            <div style={{ marginBottom: "40px" }}>
              <h2 style={{ fontSize: "20px", marginBottom: "20px" }}>Emergency Override</h2>

              {/* Active Emergency Banner */}
              {emergencyActive && (
                <div style={{
                  marginBottom: "16px",
                  padding: "14px 20px",
                  borderRadius: "14px",
                  background: "linear-gradient(135deg, rgba(220,50,50,0.18), rgba(255,80,80,0.08))",
                  border: "1px solid rgba(255,80,80,0.4)",
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  animation: "emergency-pulse 2.8s ease-in-out infinite"
                }}>
                  <span style={{ fontSize: "22px" }}>🚨</span>
                  <div>
                    <strong style={{ color: "#ff5555", fontSize: "14px" }}>
                      EMERGENCY OVERRIDE ACTIVE — {emergencyActive.lane.toUpperCase()}
                    </strong>
                    <div style={{ fontSize: "12px", color: "var(--text-secondary)", marginTop: "2px" }}>
                      Clearing in <strong style={{ color: "#ff8888" }}>{emergencySecondsLeft}s</strong> — all other lanes held RED
                    </div>
                  </div>
                </div>
              )}

              {/* Toast */}
              {toast && (
                <div style={{
                  marginBottom: "12px",
                  padding: "10px 16px",
                  borderRadius: "10px",
                  background: "rgba(255,80,80,0.15)",
                  border: "1px solid rgba(255,80,80,0.3)",
                  fontSize: "13px",
                  color: "#ff8888"
                }}>
                  ✅ Emergency override sent for <strong>{toast.lane.toUpperCase()}</strong>
                </div>
              )}

              <div style={{ display: "flex", gap: "20px", flexWrap: "wrap" }}>
                {["lane1", "lane2", "lane3", "lane4"].map((lane) => {
                  const isThisEmergency = emergencyActive?.lane === lane;
                  return (
                    <button
                      key={lane}
                      onClick={() => sendEmergency(lane)}
                      disabled={isThisEmergency}
                      className="neu-button neu-button-red"
                      style={{
                        padding: "15px 25px",
                        fontSize: "14px",
                        opacity: isThisEmergency ? 0.55 : 1,
                        cursor: isThisEmergency ? "not-allowed" : "pointer",
                        outline: isThisEmergency ? "2px solid #ff5555" : "none",
                        outlineOffset: "2px",
                      }}
                    >
                      {isThisEmergency ? `🚨 ACTIVE (${emergencySecondsLeft}s)` : `🚨 Override ${lane.toUpperCase()}`}
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "6px" }}>
                  <h2 style={{ fontSize: "20px", margin: 0 }}>Real-time Signal Analytics</h2>
                  {/* 2x speed badge */}
                  <span style={{
                    background: "linear-gradient(135deg, #1a73e8, #0d47a1)",
                    color: "#fff",
                    fontSize: "11px",
                    fontWeight: "700",
                    padding: "3px 10px",
                    borderRadius: "20px",
                    letterSpacing: "0.5px",
                    boxShadow: "0 2px 8px rgba(26,115,232,0.4)"
                  }}>⚡ 2× SPEED</span>
                  {/* Live dot */}
                  <span style={{ display: "flex", alignItems: "center", gap: "5px", fontSize: "12px", color: "var(--accent-green)" }}>
                    <span style={{
                      width: "8px",
                      height: "8px",
                      borderRadius: "50%",
                      backgroundColor: "var(--accent-green)",
                      display: "inline-block",
                      animation: "pulse 1.5s infinite"
                    }}></span>
                    LIVE
                  </span>
                </div>
                <p style={{ color: "var(--text-secondary)", margin: 0, fontSize: "14px" }}>
                  Current Green: <strong style={{ color: "var(--accent-green)" }}>{currentGreen ? currentGreen.toUpperCase() : "NONE"}</strong>
                  {" "}&nbsp;|&nbsp;{" "}
                  State: <strong style={{ color: "var(--accent-blue)" }}>{signalState ? signalState.toUpperCase() : "NONE"}</strong>
                  {" "}&nbsp;|&nbsp;{" "}
                  <span style={{ color: "var(--text-secondary)" }}>Updates every 5s</span>
                </p>
              </div>
            </div>

            {/* The Lane Cards */}
            <div style={{ display: "flex", gap: "30px", flexWrap: "nowrap", overflowX: "auto", paddingBottom: "20px", paddingRight: "20px" }}>
              {["lane1", "lane2", "lane3", "lane4"].map((lane, i) => {
                const laneData = data[lane] || { count: 0, time: new Date() };
                const isActive = lane === currentGreen;

                return (
                  <div key={i} className="neu-card" style={{
                    padding: "30px",
                    width: "220px",
                    flexShrink: 0,
                    display: "flex",
                    flexDirection: "column"
                  }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "25px" }}>
                      <h2 style={{ margin: 0, fontSize: "20px", fontWeight: "600" }}>{lane.toUpperCase()}</h2>
                      {/* Status Dot */}
                      <div style={{
                        width: "10px",
                        height: "10px",
                        borderRadius: "50%",
                        backgroundColor: isActive ? "var(--accent-green)" : "var(--accent-red)",
                        boxShadow: isActive ? "0 0 8px var(--accent-green)" : "0 0 8px var(--accent-red)"
                      }}></div>
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "15px" }}>
                      <span style={{ color: "var(--text-secondary)", fontSize: "14px" }}>Vehicles</span>
                      <span style={{ fontWeight: "bold", color: isActive ? "var(--accent-green)" : "var(--text-primary)" }}>
                        {laneData.count} <span style={{ fontSize: "11px", opacity: 0.7 }}>veh/min</span>
                      </span>
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "25px" }}>
                      <span style={{ color: "var(--text-secondary)", fontSize: "14px" }}>Last Update</span>
                      <span style={{ fontWeight: "bold", fontSize: "12px" }}>{new Date(laneData.time).toLocaleTimeString()}</span>
                    </div>

                    {/* Neumorphic Traffic Lights */}
                    <div className="neu-inset" style={{
                      width: "100%",
                      padding: "15px 0",
                      display: "flex",
                      justifyContent: "center",
                      gap: "15px",
                      marginTop: "auto"
                    }}>

                      {/* 🔴 RED */}
                      <div className={!isActive ? "glow-red" : ""} style={{
                        width: "25px",
                        height: "25px",
                        borderRadius: "50%",
                        backgroundColor: !isActive ? "var(--accent-red)" : "transparent",
                        boxShadow: !isActive ? "none" : "inset 3px 3px 6px var(--shadow-dark), inset -3px -3px 6px var(--shadow-light)",
                        transition: "all 0.3s ease"
                      }}></div>

                      {/* 🟡 YELLOW */}
                      <div className={isActive && signalState === "yellow" ? "glow-yellow" : ""} style={{
                        width: "25px",
                        height: "25px",
                        borderRadius: "50%",
                        backgroundColor: isActive && signalState === "yellow" ? "var(--accent-yellow)" : "transparent",
                        boxShadow: isActive && signalState === "yellow" ? "none" : "inset 3px 3px 6px var(--shadow-dark), inset -3px -3px 6px var(--shadow-light)",
                        transition: "all 0.3s ease"
                      }}></div>

                      {/* 🟢 GREEN */}
                      <div className={isActive && signalState === "green" ? "glow-green" : ""} style={{
                        width: "25px",
                        height: "25px",
                        borderRadius: "50%",
                        backgroundColor: isActive && signalState === "green" ? "var(--accent-green)" : "transparent",
                        boxShadow: isActive && signalState === "green" ? "none" : "inset 3px 3px 6px var(--shadow-dark), inset -3px -3px 6px var(--shadow-light)",
                        transition: "all 0.3s ease"
                      }}></div>

                    </div>

                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

    </div>
  );
}

export default Dashboard;
