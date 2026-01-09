import React, { useEffect, useState, MouseEvent } from "react";
import { HashRouter, Routes, Route, Link, useLocation } from "react-router-dom";
import { useStore } from "./store";
import { api } from "./api";
import { Icons } from "./icons";

// Ripple effect hook
function useRipple() {
  const createRipple = (event: MouseEvent<HTMLButtonElement>) => {
    const button = event.currentTarget;
    const ripple = document.createElement("span");
    const rect = button.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const x = event.clientX - rect.left - size / 2;
    const y = event.clientY - rect.top - size / 2;

    ripple.style.width = ripple.style.height = `${size}px`;
    ripple.style.left = `${x}px`;
    ripple.style.top = `${y}px`;
    ripple.classList.add("ripple");

    button.appendChild(ripple);
    setTimeout(() => ripple.remove(), 600);
  };

  return createRipple;
}

// Main App Component
function App() {
  const { theme } = useStore();

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  return (
    <HashRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Controls />} />
          <Route path="/timers" element={<Timers />} />
          <Route path="/config" element={<Configuration />} />
        </Routes>
      </Layout>
    </HashRouter>
  );
}

// Layout with StatusBar and TabBar
function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="app">
      <StatusBar />
      <main className="content">{children}</main>
      <TabBar />
    </div>
  );
}

// Status Bar Component
function StatusBar() {
  const { status, setStatus } = useStore();
  const createRipple = useRipple();

  const loadStatus = async () => {
    try {
      const data = await api.getStatus();
      console.log("Status loaded:", JSON.stringify(data));
      console.log("Connected type:", typeof data.connected, data.connected);
      setStatus(data);
    } catch (err) {
      console.error("Failed to load status:", err);
    }
  };

  useEffect(() => {
    loadStatus();
    // Опрос чаще когда таймер активен
    const interval = setInterval(
      loadStatus,
      status?.timer?.scheduled ? 2000 : 8000,
    );
    return () => clearInterval(interval);
  }, [status?.timer?.scheduled]);

  const handleReloadClick = (e: MouseEvent<HTMLButtonElement>) => {
    createRipple(e);
    loadStatus();
  };

  const powerState = status?.power_state || "—";
  const isConnected = Boolean(status?.connected);

  return (
    <div className="status-bar">
      <span className="status-ip">
        {status?.ip_address || "Not configured"}
      </span>
      <span className="status-connection status-with-icon">
        {isConnected ? (
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="var(--success)"
            stroke="var(--success)"
            strokeWidth="2"
          >
            <circle cx="12" cy="12" r="10" />
          </svg>
        ) : (
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="var(--danger)"
            stroke="var(--danger)"
            strokeWidth="2"
          >
            <circle cx="12" cy="12" r="10" />
          </svg>
        )}
        {isConnected ? "Connected" : "Disconnected"}
      </span>
      <span className="status-power">Power: {powerState}</span>
      <button
        onMouseDown={handleReloadClick}
        className="btn-reload"
        aria-label="Reload"
      >
        <Icons.RefreshCw />
      </button>
    </div>
  );
}

// Tab Bar Navigation
function TabBar() {
  const location = useLocation();

  const tabs = [
    { path: "/", label: "Controls", Icon: Icons.Circle },
    { path: "/timers", label: "Timers", Icon: Icons.Clock },
    { path: "/config", label: "Config", Icon: Icons.Settings },
  ];

  return (
    <nav className="tab-bar">
      {tabs.map((tab) => (
        <Link
          key={tab.path}
          to={tab.path}
          className={`tab ${location.pathname === tab.path ? "active" : ""}`}
        >
          <tab.Icon />
          <span>{tab.label}</span>
        </Link>
      ))}
    </nav>
  );
}

// ============== CONTROLS PAGE ==============

function Controls() {
  const createRipple = useRipple();

  const executeAction = async (action: string, times = 1) => {
    try {
      for (let i = 0; i < times; i++) {
        await api.executeAction(action);
      }
    } catch (err) {
      console.error("Action failed:", err);
    }
  };

  const handleClick =
    (action: string, times = 1) =>
    (e: MouseEvent<HTMLButtonElement>) => {
      createRipple(e);
      executeAction(action, times);
    };

  return (
    <div className="page controls-page">
      {/* Power & System */}
      <section className="control-section">
        <h2>Power & System</h2>
        <div className="button-row">
          <button
            onMouseDown={handleClick("power_on")}
            className="btn btn-success"
          >
            <Icons.Power /> Power ON
          </button>
          <button
            onMouseDown={handleClick("power_off")}
            className="btn btn-danger"
          >
            <Icons.Power /> Power OFF
          </button>
        </div>
        <div className="button-row">
          <button onMouseDown={handleClick("home")} className="btn">
            <Icons.Home /> Home
          </button>
          <button onMouseDown={handleClick("back")} className="btn">
            <Icons.ArrowLeft /> Back
          </button>
          <button onMouseDown={handleClick("exit")} className="btn">
            <Icons.X /> Exit
          </button>
        </div>
      </section>

      {/* Playback & Volume */}
      <section className="control-section">
        <h2>Playback & Volume</h2>

        <div className="button-row">
          <button onMouseDown={handleClick("vol_down")} className="btn">
            <Icons.VolumeDown /> Vol −
          </button>
          <button onMouseDown={handleClick("vol_up")} className="btn">
            <Icons.VolumeUp /> Vol +
          </button>
          <button onMouseDown={handleClick("mute_toggle")} className="btn">
            <Icons.VolumeX /> Mute
          </button>
          <button
            onMouseDown={handleClick("set_default_volume")}
            className="btn btn-secondary btn-compact"
            aria-label="Set Default Volume"
            title="Set Default Volume"
          >
            <Icons.Save />
          </button>
        </div>

        <div className="button-row">
          <button onMouseDown={handleClick("prev")} className="btn">
            <Icons.SkipBack />
          </button>
          <button onMouseDown={handleClick("pause")} className="btn">
            <Icons.Pause />
          </button>
          <button onMouseDown={handleClick("play")} className="btn">
            <Icons.Play />
          </button>
          <button onMouseDown={handleClick("next")} className="btn">
            <Icons.SkipForward />
          </button>
        </div>

        <div className="button-row">
          <button
            onMouseDown={handleClick("rewind", 2)}
            className="btn btn-compact btn-x2"
            aria-label="Rewind x2"
            title="Rewind x2"
          >
            <Icons.Rewind />
          </button>
          <button onMouseDown={handleClick("rewind")} className="btn">
            <Icons.Rewind />
          </button>
          <button onMouseDown={handleClick("forward")} className="btn">
            <Icons.FastForward />
          </button>
          <button
            onMouseDown={handleClick("forward", 2)}
            className="btn btn-compact btn-x2"
            aria-label="Forward x2"
            title="Forward x2"
          >
            <Icons.FastForward />
          </button>
        </div>
      </section>

      {/* D-Pad Navigation */}
      <section className="control-section">
        <h2>Navigation</h2>
        <div className="dpad">
          <button onMouseDown={handleClick("up")} className="btn dpad-up">
            <Icons.ChevronUp />
          </button>
          <button onMouseDown={handleClick("left")} className="btn dpad-left">
            <Icons.ChevronLeft />
          </button>
          <button onMouseDown={handleClick("confirm")} className="btn dpad-ok">
            <Icons.Circle />
          </button>
          <button onMouseDown={handleClick("right")} className="btn dpad-right">
            <Icons.ChevronRight />
          </button>
          <button onMouseDown={handleClick("down")} className="btn dpad-down">
            <Icons.ChevronDown />
          </button>
        </div>
      </section>

      {/* Quick Apps */}
      <section className="control-section">
        <h2>Quick Apps</h2>
        <button
          onMouseDown={handleClick("open_youtube")}
          className="btn btn-app"
        >
          <Icons.Youtube /> YouTube
        </button>
      </section>
    </div>
  );
}

// ============== TIMERS PAGE ==============

function Timers() {
  const { status, setStatus } = useStore();
  const [countdown, setCountdown] = useState("");
  const [localRemaining, setLocalRemaining] = useState(0);
  const createRipple = useRipple();

  // Синхронизируем локальный счетчик с сервером
  useEffect(() => {
    if (status?.timer.scheduled && status.timer.remaining_seconds > 0) {
      setLocalRemaining(status.timer.remaining_seconds);
    } else {
      setLocalRemaining(0);
      setCountdown("");
    }
  }, [status?.timer.scheduled, status?.timer.remaining_seconds]);

  // Локальный тикер каждую секунду
  useEffect(() => {
    if (localRemaining <= 0) {
      setCountdown("");
      return;
    }

    const updateCountdown = () => {
      const remaining = localRemaining;
      const minutes = Math.floor(remaining / 60);
      const seconds = remaining % 60;

      if (minutes > 0) {
        setCountdown(
          `${minutes} minute${minutes !== 1 ? "s" : ""} ${seconds}s`,
        );
      } else {
        setCountdown(`${seconds} second${seconds !== 1 ? "s" : ""}`);
      }
    };

    updateCountdown();
    const interval = setInterval(() => {
      setLocalRemaining((prev) => {
        if (prev <= 1) {
          setCountdown("");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [localRemaining]);

  const setTimer = async (minutes: number) => {
    try {
      await api.setTimer(minutes);
      // Принудительно обновляем статус
      const newStatus = await api.getStatus();
      setStatus(newStatus);
    } catch (err) {
      console.error("Failed to set timer:", err);
    }
  };

  const cancelTimer = async () => {
    try {
      await api.cancelTimer();
      const newStatus = await api.getStatus();
      setStatus(newStatus);
    } catch (err) {
      console.error("Failed to cancel timer:", err);
    }
  };

  const handleTimerClick =
    (minutes: number) => (e: MouseEvent<HTMLButtonElement>) => {
      createRipple(e);
      setTimer(minutes);
    };

  const handleCancelClick = (e: MouseEvent<HTMLButtonElement>) => {
    createRipple(e);
    cancelTimer();
  };

  return (
    <div className="page timers-page">
      <section className="control-section">
        <h2>Power Off Timer</h2>

        {status?.timer.scheduled && (
          <div className="timer-display active">
            <div className="timer-text">TV will turn off in</div>
            <div className="timer-countdown">{countdown}</div>
          </div>
        )}

        <div className="button-column">
          <button onMouseDown={handleTimerClick(10)} className="btn btn-timer">
            ⏰ 10 minutes
          </button>
          <button onMouseDown={handleTimerClick(30)} className="btn btn-timer">
            ⏰ 30 minutes
          </button>
          <button onMouseDown={handleTimerClick(45)} className="btn btn-timer">
            ⏰ 45 minutes
          </button>
          <button onMouseDown={handleTimerClick(60)} className="btn btn-timer">
            ⏰ 1 hour
          </button>

          {status?.timer.scheduled && (
            <button onMouseDown={handleCancelClick} className="btn btn-danger">
              ✕ Cancel Timer
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

// ============== CONFIGURATION PAGE ==============

function Configuration() {
  const { setConfig, theme, toggleTheme } = useStore();
  const createRipple = useRipple();
  const [formData, setFormData] = useState({
    device_name: "",
    ip_address: "",
    security_token: "",
    default_volume: 12,
  });
  const [discovering, setDiscovering] = useState(false);
  const [foundIPs, setFoundIPs] = useState<string[]>([]);

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    try {
      const data = await api.getConfig();
      setConfig(data);
      setFormData({
        device_name: data.tv.device_name,
        ip_address: data.tv.ip_address,
        security_token: data.tv.security_token,
        default_volume: data.preferences.default_volume,
      });
    } catch (err) {
      console.error("Failed to load config:", err);
    }
  };

  const saveConfig = async () => {
    try {
      const data = await api.saveConfig({
        tv: {
          device_name: formData.device_name,
          ip_address: formData.ip_address,
          security_token: formData.security_token,
        },
        preferences: {
          default_volume: formData.default_volume,
          theme: theme,
        },
      });
      setConfig(data);
      alert("Configuration saved!");
    } catch (err) {
      console.error("Failed to save config:", err);
      alert("Failed to save configuration");
    }
  };

  const resetConfig = async () => {
    if (!confirm("Reset to default configuration?")) return;

    try {
      const data = await api.resetConfig();
      setConfig(data);
      setFormData({
        device_name: data.tv.device_name,
        ip_address: data.tv.ip_address,
        security_token: data.tv.security_token,
        default_volume: data.preferences.default_volume,
      });
      alert("Configuration reset!");
    } catch (err) {
      console.error("Failed to reset config:", err);
      alert("Failed to reset configuration");
    }
  };

  const discoverTVs = async () => {
    setDiscovering(true);
    setFoundIPs([]);
    try {
      const result = await api.discoverTVs();
      setFoundIPs(result.found);
    } catch (err) {
      console.error("Discovery failed:", err);
      alert("Discovery failed");
    } finally {
      setDiscovering(false);
    }
  };

  const handleSaveClick = (e: MouseEvent<HTMLButtonElement>) => {
    createRipple(e);
    saveConfig();
  };

  const handleResetClick = (e: MouseEvent<HTMLButtonElement>) => {
    createRipple(e);
    resetConfig();
  };

  const handleDiscoverClick = (e: MouseEvent<HTMLButtonElement>) => {
    createRipple(e);
    discoverTVs();
  };

  const handleThemeClick = (e: MouseEvent<HTMLButtonElement>) => {
    createRipple(e);
    toggleTheme();
  };

  const handleIPChipClick =
    (ip: string) => (e: MouseEvent<HTMLButtonElement>) => {
      createRipple(e);
      setFormData({ ...formData, ip_address: ip });
    };

  return (
    <div className="page config-page">
      <section className="control-section">
        <h2>TV Connection</h2>

        <div className="form-group">
          <label>Device Name</label>
          <input
            type="text"
            value={formData.device_name}
            onChange={(e) =>
              setFormData({ ...formData, device_name: e.target.value })
            }
            placeholder="main"
          />
        </div>

        <div className="form-group">
          <label>TV IP Address</label>
          <input
            type="text"
            value={formData.ip_address}
            onChange={(e) =>
              setFormData({ ...formData, ip_address: e.target.value })
            }
            placeholder="192.168.88.242"
          />
        </div>

        <div className="form-group">
          <label>Security Token (PSK)</label>
          <input
            type="password"
            value={formData.security_token}
            onChange={(e) =>
              setFormData({ ...formData, security_token: e.target.value })
            }
            placeholder="****"
          />
        </div>

        <div className="form-group">
          <label>Default Volume (0-100)</label>
          <input
            type="number"
            min="0"
            max="100"
            value={formData.default_volume}
            onChange={(e) =>
              setFormData({
                ...formData,
                default_volume: parseInt(e.target.value) || 0,
              })
            }
          />
        </div>

        <div className="button-column">
          <button onMouseDown={handleSaveClick} className="btn btn-success">
            💾 Save Configuration
          </button>
          <button onMouseDown={handleResetClick} className="btn btn-danger">
            🔄 Reset to Defaults
          </button>
        </div>
      </section>

      <section className="control-section">
        <h2>Network Discovery</h2>
        <button
          onMouseDown={handleDiscoverClick}
          disabled={discovering}
          className="btn btn-secondary"
        >
          {discovering ? "🔍 Scanning..." : "🔍 Discover TVs"}
        </button>

        {foundIPs.length > 0 && (
          <div className="discovered-ips">
            <p>Found {foundIPs.length} device(s):</p>
            <div className="ip-chips">
              {foundIPs.map((ip) => (
                <button
                  key={ip}
                  className="ip-chip"
                  onMouseDown={handleIPChipClick(ip)}
                >
                  {ip}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      <section className="control-section">
        <h2>Appearance</h2>
        <button onMouseDown={handleThemeClick} className="btn btn-secondary">
          {theme === "dark" ? "☀️ Light Theme" : "🌙 Dark Theme"}
        </button>
      </section>
    </div>
  );
}

export default App;
