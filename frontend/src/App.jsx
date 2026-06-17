import { useState, useEffect } from "react";
import Login from "./Login";
import Dashboard from "./Dashboard";
import axios from "axios";

function App() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [settings, setSettings] = useState(null);

  // Load settings from backend on login
  useEffect(() => {
    if (!loggedIn) return;
    axios.get("http://localhost:5000/settings")
      .then(res => setSettings(res.data))
      .catch(() => {});
  }, [loggedIn]);

  const handleSettingsChange = (newSettings) => {
    setSettings(newSettings);
    axios.patch("http://localhost:5000/settings", newSettings).catch(() => {});
  };

  if (!loggedIn) {
    return <Login onLogin={() => setLoggedIn(true)} />;
  }

  return (
    <Dashboard
      onLogout={() => setLoggedIn(false)}
      settings={settings}
      onSettingsChange={handleSettingsChange}
    />
  );
}

export default App;