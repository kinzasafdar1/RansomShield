import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAlerts, subscribeAlerts } from '../api.js';
import { ScoreBadge, StatusBadge, Source, isBlocked } from '../components/Badge.jsx';

const FILTERS = [['all', 'All'], ['blocked', 'Blocked'], ['allowed', 'Allowed']];

export default function Alerts() {
  const nav = useNavigate();
  const [alerts, setAlerts] = useState([]);
  const [filter, setFilter] = useState('all');
  const [sort, setSort] = useState('newest');
  const [q, setQ] = useState('');

  useEffect(() => {
    getAlerts().then(setAlerts).catch(() => { });
    return subscribeAlerts((a) => setAlerts((l) => [{ ...a, _fresh: true }, ...l]));
  }, []);

  const shown = alerts.filter((a) =>
    (filter === 'all' || (filter === 'blocked' ? isBlocked(a.status) : a.status === filter)) && a.file.toLowerCase().includes(q.toLowerCase()));
  const rows = sort === 'score' ? [...shown].sort((a, b) => b.score - a.score) : shown;

  return (
    <>
      <div className="page-head">
        <div><h1>Alerts</h1><p className="sub">Every file the pipeline has judged.</p></div>
        <input type="text" placeholder="Search by file name" value={q} onChange={(e) => setQ(e.target.value)}
          style={{ padding: '8px 10px', border: '1px solid var(--line)', borderRadius: 6, background: 'var(--panel)', width: 240 }} />
      </div>
      <div className="row" style={{ marginBottom: 14 }}>
        {FILTERS.map(([k, label]) => (
          <button key={k} className={`btn ${filter === k ? 'primary' : ''}`} onClick={() => setFilter(k)}>{label}</button>
        ))}
        <button className={`btn ${sort === 'newest' ? 'primary' : ''}`} style={{ marginLeft: 'auto' }} onClick={() => setSort('newest')}>Newest first</button>
        <button className={`btn ${sort === 'score' ? 'primary' : ''}`} onClick={() => setSort('score')}>Highest score first</button>
      </div>
      <div className="card">
        {rows.length === 0 ? <div className="empty">No alerts match this filter.</div> : (
          <table>
            <thead><tr><th>Date</th><th>Time</th><th>File</th><th>Source</th><th>Family</th><th>Score</th><th>Status</th></tr></thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id} className={`click ${a._fresh ? (isBlocked(a.status) ? 'fresh bad' : 'fresh ok') : ''}`} onClick={() => nav(`/alerts/${a.id}`)}>
                  <td className="mono">{a.date}</td>
                  <td className="mono">{a.time}</td>
                  <td className="file">{a.file}</td>
                  <td><Source source={a.source} /></td>
                  <td>{a.family ? `${a.family} (${Math.round(a.familyConf * 100)}%)` : '-'}</td>
                  <td><ScoreBadge score={a.score} /></td>
                  <td><StatusBadge status={a.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}