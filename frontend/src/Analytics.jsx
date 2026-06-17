import { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Chart as ChartJS,
  CategoryScale, LinearScale, PointElement, LineElement,
  BarElement, Title, Tooltip, Legend, Filler
} from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, Filler);

const LANE_COLORS = {
  lane1: { border: '#3b82f6', bg: 'rgba(59,130,246,0.12)'  },
  lane2: { border: '#22c55e', bg: 'rgba(34,197,94,0.12)'   },
  lane3: { border: '#f59e0b', bg: 'rgba(245,158,11,0.12)'  },
  lane4: { border: '#ef4444', bg: 'rgba(239,68,68,0.12)'   },
};

// Convert flat DB rows → chart-friendly [{time, lane1, lane2, lane3, lane4}]
function rowsToHistory(rows) {
  const byTime = {};
  rows.forEach(r => {
    const t = new Date(r.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    if (!byTime[t]) byTime[t] = { time: t, lane1: 0, lane2: 0, lane3: 0, lane4: 0 };
    byTime[t][r.lane] = r.count;
  });
  return Object.values(byTime).reverse(); // oldest first
}

function Analytics({ history: liveHistory = [] }) {
  const [view,      setView]      = useState('all');
  const [chartType, setChartType] = useState('line');
  const [dataMode,  setDataMode]  = useState('live');   // 'live' | 'db'
  const [dbHistory, setDbHistory] = useState([]);
  const [dbStats,   setDbStats]   = useState([]);
  const [dbEmergencies, setDbEmergencies] = useState([]);
  const [dbLoading, setDbLoading] = useState(false);
  const [dbError,   setDbError]   = useState(null);

  // Fetch historical data from DB
  const loadDbHistory = () => {
    setDbLoading(true);
    setDbError(null);
    Promise.all([
      axios.get('http://localhost:5000/history/traffic?limit=300'),
      axios.get('http://localhost:5000/history/stats'),
      axios.get('http://localhost:5000/history/emergencies?limit=20'),
    ])
      .then(([trafficRes, statsRes, emergencyRes]) => {
        setDbHistory(rowsToHistory(trafficRes.data));
        setDbStats(statsRes.data);
        setDbEmergencies(emergencyRes.data);
        setDbLoading(false);
      })
      .catch(() => {
        setDbError('Could not reach the backend database.');
        setDbLoading(false);
      });
  };

  useEffect(() => {
    if (dataMode === 'db') loadDbHistory();
  }, [dataMode]);

  const history = dataMode === 'db' ? dbHistory : liveHistory;

  const labels = history.map(h => h.time);
  const lanes  = view === 'all' ? ['lane1', 'lane2', 'lane3', 'lane4'] : [view];

  const datasets = lanes.map(lane => ({
    label: lane.toUpperCase(),
    data: history.map(h => h[lane]),
    borderColor: LANE_COLORS[lane].border,
    backgroundColor: LANE_COLORS[lane].bg,
    borderWidth: 2.5,
    pointBackgroundColor: LANE_COLORS[lane].border,
    pointBorderColor: '#fff',
    pointBorderWidth: 2,
    pointRadius: history.length > 15 ? 2 : 4,
    tension: 0.4,
    fill: chartType === 'line',
  }));

  const chartData = { labels, datasets };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 300 },
    plugins: {
      legend: {
        display: view === 'all',
        position: 'top',
        labels: { color: '#64748b', usePointStyle: true, pointStyleWidth: 10, padding: 20 }
      },
      tooltip: {
        backgroundColor: '#1e293b', titleColor: '#f8fafc',
        bodyColor: '#94a3b8', padding: 12, cornerRadius: 8,
        callbacks: { label: ctx => ` ${ctx.dataset.label}: ${ctx.parsed.y} veh/min` }
      }
    },
    scales: {
      y: {
        min: 0, max: 30,
        grid: { color: 'rgba(0,0,0,0.05)' },
        border: { display: false },
        ticks: { color: '#64748b', callback: v => `${v}` }
      },
      x: {
        grid: { display: false },
        border: { display: false },
        ticks: { color: '#64748b', maxTicksLimit: 10, maxRotation: 0 }
      }
    }
  };

  const avg     = lane => !history.length ? 0 : (history.reduce((s, h) => s + (h[lane] || 0), 0) / history.length).toFixed(1);
  const peak    = lane => history.length ? Math.max(...history.map(h => h[lane] || 0)) : 0;
  const current = lane => history.length ? history[history.length - 1][lane] || 0 : 0;

  // DB per-lane stats helper
  const dbStat = (lane, key) => {
    const row = dbStats.find(r => r.lane === lane);
    return row ? row[key] : '—';
  };

  const hasData = history.length > 0;

  return (
    <div style={{ animation: 'fadeIn 0.3s ease' }}>

      {/* Header */}
      <div style={{ marginBottom: '32px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '28px', margin: '0 0 5px 0' }}>Analytics</h1>
          <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
            {dataMode === 'live'
              ? <>Live in-session data &nbsp;·&nbsp; <strong style={{ color: 'var(--accent-blue)' }}>{liveHistory.length}</strong> snapshots</>
              : <>Full database history &nbsp;·&nbsp; <strong style={{ color: 'var(--accent-blue)' }}>{history.length}</strong> time buckets</>
            }
          </p>
        </div>

        {/* Data source toggle */}
        <div className="neu-inset" style={{ display: 'flex', padding: '5px', borderRadius: '12px', gap: '5px' }}>
          {[
            { key: 'live', label: '⚡ Live Session' },
            { key: 'db',   label: '🗄️ Database History' },
          ].map(m => (
            <button key={m.key} onClick={() => setDataMode(m.key)} style={{
              padding: '8px 16px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontSize: '13px',
              backgroundColor: dataMode === m.key ? 'var(--bg-color)' : 'transparent',
              boxShadow: dataMode === m.key ? '3px 3px 6px var(--shadow-dark), -3px -3px 6px var(--shadow-light)' : 'none',
              color: dataMode === m.key ? 'var(--accent-blue)' : 'var(--text-secondary)',
              fontWeight: '600', transition: 'all 0.2s',
            }}>{m.label}</button>
          ))}
          {dataMode === 'db' && (
            <button onClick={loadDbHistory} style={{
              padding: '8px 12px', borderRadius: '8px', border: 'none', cursor: 'pointer',
              background: 'transparent', color: 'var(--accent-green)', fontWeight: '700', fontSize: '14px'
            }} title="Refresh">↻</button>
          )}
        </div>
      </div>

      {/* DB loading / error state */}
      {dataMode === 'db' && dbLoading && (
        <div className="neu-card" style={{ padding: '30px', textAlign: 'center', marginBottom: '24px', color: 'var(--text-secondary)' }}>
          ⏳ Loading database history…
        </div>
      )}
      {dataMode === 'db' && dbError && (
        <div className="neu-card" style={{ padding: '20px', marginBottom: '24px', color: 'var(--accent-red)', textAlign: 'center' }}>
          ⚠️ {dbError}
        </div>
      )}

      {/* DB All-time stats (only in DB mode) */}
      {dataMode === 'db' && dbStats.length > 0 && (
        <div className="neu-card" style={{ padding: '24px', marginBottom: '24px' }}>
          <h2 style={{ fontSize: '16px', margin: '0 0 16px 0', fontWeight: '700' }}>🗄️ All-Time Database Stats</h2>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ color: 'var(--text-secondary)', textAlign: 'left' }}>
                  {['Lane', 'Records', 'Avg veh/min', 'Peak veh/min', 'First Seen', 'Last Seen'].map(h => (
                    <th key={h} style={{ padding: '8px 12px', fontWeight: '600', borderBottom: '1px solid rgba(128,128,128,0.1)' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {dbStats.map(row => (
                  <tr key={row.lane}>
                    <td style={{ padding: '10px 12px', fontWeight: '700', color: LANE_COLORS[row.lane]?.border }}>{row.lane.toUpperCase()}</td>
                    <td style={{ padding: '10px 12px' }}>{row.total}</td>
                    <td style={{ padding: '10px 12px' }}>{row.avg_count}</td>
                    <td style={{ padding: '10px 12px', color: 'var(--accent-yellow)', fontWeight: '700' }}>{row.peak_count}</td>
                    <td style={{ padding: '10px 12px', color: 'var(--text-secondary)', fontSize: '12px' }}>{new Date(row.first_seen).toLocaleString()}</td>
                    <td style={{ padding: '10px 12px', color: 'var(--text-secondary)', fontSize: '12px' }}>{new Date(row.last_seen).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Emergency log (DB mode only) */}
      {dataMode === 'db' && dbEmergencies.length > 0 && (
        <div className="neu-card" style={{ padding: '24px', marginBottom: '24px' }}>
          <h2 style={{ fontSize: '16px', margin: '0 0 14px 0', fontWeight: '700' }}>🚨 Recent Emergency Events</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {dbEmergencies.map(e => (
              <div key={e.id} className="neu-inset" style={{ padding: '10px 16px', borderRadius: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: '700', color: 'var(--accent-red)' }}>🚨 {e.lane.toUpperCase()}</span>
                <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{new Date(e.ts).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Lane summary cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px', marginBottom: '24px' }}>
        {['lane1', 'lane2', 'lane3', 'lane4'].map(lane => (
          <div key={lane} className="neu-card"
            style={{ padding: '20px', cursor: 'pointer', border: view === lane ? `2px solid ${LANE_COLORS[lane].border}` : '2px solid transparent', transition: 'border 0.2s' }}
            onClick={() => setView(view === lane ? 'all' : lane)}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <span style={{ fontWeight: '700', fontSize: '13px', color: LANE_COLORS[lane].border }}>{lane.toUpperCase()}</span>
              <div style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: LANE_COLORS[lane].border }} />
            </div>
            <div style={{ fontSize: '26px', fontWeight: '800', marginBottom: '4px' }}>{current(lane)}</div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '10px' }}>veh/min now</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'var(--text-secondary)' }}>
              <span>Avg <strong style={{ color: 'var(--text-primary)' }}>{avg(lane)}</strong></span>
              <span>Peak <strong style={{ color: LANE_COLORS[lane].border }}>{peak(lane)}</strong></span>
            </div>
            {dataMode === 'db' && (
              <div style={{ marginTop: '8px', fontSize: '11px', color: 'var(--text-secondary)', borderTop: '1px solid rgba(128,128,128,0.1)', paddingTop: '8px' }}>
                {dbStat(lane, 'total')} DB records
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Chart card */}
      <div className="neu-card" style={{ padding: '30px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '25px', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h2 style={{ fontSize: '18px', margin: '0 0 4px 0' }}>
              {view === 'all' ? 'All Lanes' : view.toUpperCase()} — Vehicle Count Over Time
            </h2>
            <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: '13px' }}>
              {dataMode === 'live' ? 'Live session · updates every 5s' : 'Database history · last 300 snapshots'}
            </p>
          </div>

          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            {/* Lane filter */}
            <div className="neu-inset" style={{ display: 'flex', padding: '4px', borderRadius: '10px', gap: '4px' }}>
              {['all', 'lane1', 'lane2', 'lane3', 'lane4'].map(v => (
                <button key={v} onClick={() => setView(v)} style={{
                  padding: '6px 12px', borderRadius: '7px', border: 'none', cursor: 'pointer',
                  backgroundColor: view === v ? 'var(--bg-color)' : 'transparent',
                  boxShadow: view === v ? '3px 3px 6px var(--shadow-dark), -3px -3px 6px var(--shadow-light)' : 'none',
                  color: view === v ? (v === 'all' ? 'var(--accent-blue)' : LANE_COLORS[v]?.border) : 'var(--text-secondary)',
                  fontWeight: '600', fontSize: '12px', transition: 'all 0.2s', textTransform: 'uppercase'
                }}>
                  {v === 'all' ? 'All' : v.replace('lane', 'L')}
                </button>
              ))}
            </div>

            {/* Chart type */}
            <div className="neu-inset" style={{ display: 'flex', padding: '4px', borderRadius: '10px', gap: '4px' }}>
              {['line', 'bar'].map(t => (
                <button key={t} onClick={() => setChartType(t)} style={{
                  padding: '6px 12px', borderRadius: '7px', border: 'none', cursor: 'pointer',
                  backgroundColor: chartType === t ? 'var(--bg-color)' : 'transparent',
                  boxShadow: chartType === t ? '3px 3px 6px var(--shadow-dark), -3px -3px 6px var(--shadow-light)' : 'none',
                  color: chartType === t ? 'var(--accent-blue)' : 'var(--text-secondary)',
                  fontWeight: '600', fontSize: '12px', transition: 'all 0.2s'
                }}>
                  {t === 'line' ? '📈 Line' : '📊 Bar'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="neu-inset" style={{ height: '380px', padding: '20px', borderRadius: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {!hasData ? (
            <div style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
              <div style={{ fontSize: '48px', marginBottom: '12px' }}>
                {dataMode === 'db' ? '🗄️' : '📡'}
              </div>
              <p style={{ margin: 0, fontWeight: '600' }}>
                {dataMode === 'db' ? 'No historical data yet' : 'Waiting for live data…'}
              </p>
              <p style={{ margin: '6px 0 0 0', fontSize: '13px' }}>
                {dataMode === 'db' ? 'Data appears here once the AI simulator has been running' : 'Switch to Dashboard tab and wait a few seconds'}
              </p>
            </div>
          ) : chartType === 'line' ? (
            <Line data={chartData} options={chartOptions} style={{ width: '100%', height: '100%' }} />
          ) : (
            <Bar data={chartData} options={chartOptions} style={{ width: '100%', height: '100%' }} />
          )}
        </div>
      </div>
    </div>
  );
}

export default Analytics;
