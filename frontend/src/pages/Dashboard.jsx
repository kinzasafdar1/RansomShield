import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { getStats, getAlerts, subscribeAlerts } from '../api.js';
import { ScoreBadge, StatusBadge, Source, isBlocked } from '../components/Badge.jsx';
import CountUp from '../components/CountUp.jsx';
import Icon from '../components/Icon.jsx';
import ScanHero from '../components/ScanHero.jsx';

function Skeleton() {
  return (
    <>
      <div className="sk sk-title" />
      <div className="grid-4">{[0, 1, 2, 3].map((i) => <div key={i} className="card sk sk-card" />)}</div>
      <div className="grid-2"><div className="card sk sk-tall" /><div className="card sk sk-tall" /></div>
    </>
  );
}

export default function Dashboard() {
  const nav = useNavigate();
  const [stats, setStats] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([getStats(), getAlerts()])
      .then(([s, a]) => { setStats(s); setAlerts(a); })
      .catch(() => setError("Couldn't reach the backend. Check that it's running on 127.0.0.1:8000."));
    return subscribeAlerts((a) => setAlerts((list) => [{ ...a, _fresh: true }, ...list].slice(0, 50)));
  }, []);

  if (error) return <div className="toast-row">{error}</div>;
  if (!stats) return <Skeleton />;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Dashboard</h1>
          <p className="sub">Watching your monitored folders and USB drives.</p>
        </div>
        <div className="row">
        <div className="status-pill">
          <span className="orb"><Icon name="shield" size={20} /></span>
          <div>
            <div className="status-title">{stats.status === 'protected' ? 'Protected' : stats.status}</div>
            <div className="muted">Real-time protection on</div>
          </div>
        </div>
        </div>
      </div>

      <ScanHero />

      <div className="grid-4">
        <div className="card stat teal"><div className="label">Files scanned</div><div className="value"><CountUp value={stats.scanned} /></div></div>
        <div className="card stat red"><div className="label">Threats blocked</div><div className="value red"><CountUp value={stats.blocked} /></div></div>
        <div className="card stat amber"><div className="label">Decoys active</div><div className="value"><CountUp value={stats.decoys} /></div></div>
        <div className="card stat green"><div className="label">Average scan time</div><div className="value"><CountUp value={stats.avgScanSec} decimals={1} /> s</div></div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h2>Live alerts</h2>
          <table>
            <thead><tr><th>File</th><th>Source</th><th>Score</th><th>Status</th></tr></thead>
            <tbody>
              {alerts.slice(0, 6).map((a) => (
                <tr key={a.id} className={`click ${a._fresh ? (isBlocked(a.status) ? 'fresh bad' : 'fresh ok') : ''}`} onClick={() => nav(`/alerts/${a.id}`)}>
                  <td><div className="file">{a.file}</div><div className="muted">{a.family ? `${a.family} family` : 'No family match'}</div></td>
                  <td><Source source={a.source} /></td>
                  <td><ScoreBadge score={a.score} /></td>
                  <td><StatusBadge status={a.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card">
          <h2>Files scanned today</h2>
          <div style={{ height: 260 }}>
            <ResponsiveContainer>
              <AreaChart data={stats.perHour}>
                <defs>
                  <linearGradient id="scanFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--teal)" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="var(--teal)" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="var(--line)" vertical={false} />
                <XAxis dataKey="h" tick={{ fill: 'var(--ink-3)', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'var(--ink-3)', fontSize: 12 }} axisLine={false} tickLine={false} width={36} />
                <Tooltip contentStyle={{ background: 'var(--panel)', border: '1px solid var(--line)', borderRadius: 6 }} />
                <Area type="monotone" dataKey="scans" stroke="var(--teal)" fill="url(#scanFill)" strokeWidth={2.5}
                  isAnimationActive animationDuration={1400} animationEasing="ease-out" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </>
  );
}
