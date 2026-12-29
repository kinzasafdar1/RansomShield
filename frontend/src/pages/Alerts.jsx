import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAlerts, subscribeAlerts } from '../api.js';
import { ScoreBadge, StatusBadge, Source, isBlocked } from '../components/Badge.jsx';
import { loadTriage, severityOf } from '../triage.js';

const FILTERS = [['all', 'All'], ['blocked', 'Blocked'], ['allowed', 'Allowed']];
const SEVERITY = [['any', 'Any severity'], ['high', 'High'], ['medium', 'Medium'], ['low', 'Low']];
const TRIAGE_LABEL = { reviewed: 'Reviewed', false_positive: 'False positive' };

export default function Alerts() {
  const nav = useNavigate();
  const [alerts, setAlerts] = useState([]);
  const [filter, setFilter] = useState('all');
  const [severity, setSeverity] = useState('any');
  const [unreviewed, setUnreviewed] = useState(false);
  const [sort, setSort] = useState('newest');
  const [q, setQ] = useState('');
  const [triage] = useState(loadTriage);

  useEffect(() => {
    getAlerts().then(setAlerts).catch(() => { });
    return subscribeAlerts((a) => setAlerts((l) => [{ ...a, _fresh: true }, ...l]));
  }, []);

  const shown = alerts.filter((a) =>
    (filter === 'all' || (filter === 'blocked' ? isBlocked(a.status) : a.status === filter)) &&
    (severity === 'any' || severityOf(a.score) === severity) &&
    (!unreviewed || !triage[a.id]) &&
    a.file.toLowerCase().includes(q.toLowerCase()));
  const rows = sort === 'score' ? [...shown].sort((a, b) => b.score - a.score) : shown;

  const count = (fn) => alerts.filter(fn).length;
  const summary = [
    ['Total', alerts.length],
    ['High', count((a) => severityOf(a.score) === 'high')],
    ['Medium', count((a) => severityOf(a.score) === 'medium')],
    ['Low', count((a) => severityOf(a.score) === 'low')],
    ['Needs review', count((a) => !triage[a.id])],
  ];

  return (
    <>
      <div className="page-head">
        <div><h1>Alerts</h1><p className="sub">Every file the pipeline has judged.</p></div>
        <input type="text" placeholder="Search by file name" value={q} onChange={(e) => setQ(e.target.value)}
          style={{ padding: '8px 10px', border: '1px solid var(--line)', borderRadius: 6, background: 'var(--panel)', width: 240 }} />
      </div>

      <div className="row" style={{ marginBottom: 14, gap: 12, flexWrap: 'wrap' }}>
        {summary.map(([label, value]) => (
          <div key={label} className="card" style={{ padding: '10px 16px', minWidth: 110 }}>
            <div className="muted">{label}</div>
            <div style={{ fontSize: 24, fontWeight: 600 }}>{value}</div>
          </div>
        ))}
      </div>

      <div className="row" style={{ marginBottom: 10 }}>
        {FILTERS.map(([k, label]) => (
          <button key={k} className={`btn ${filter === k ? 'primary' : ''}`} onClick={() => setFilter(k)}>{label}</button>
        ))}
        <button className={`btn ${sort === 'newest' ? 'primary' : ''}`} style={{ marginLeft: 'auto' }} onClick={() => setSort('newest')}>Newest first</button>
        <button className={`btn ${sort === 'score' ? 'primary' : ''}`} onClick={() => setSort('score')}>Highest score first</button>
      </div>
      <div className="row" style={{ marginBottom: 14 }}>
        {SEVERITY.map(([k, label]) => (
          <button key={k} className={`btn ${severity === k ? 'primary' : ''}`} onClick={() => setSeverity(k)}>{label}</button>
        ))}
        <button className={`btn ${unreviewed ? 'primary' : ''}`} style={{ marginLeft: 'auto' }} onClick={() => setUnreviewed(!unreviewed)}>Unreviewed only</button>
      </div>

      <div className="card">
        {rows.length === 0 ? <div className="empty">No alerts match this filter.</div> : (
          <table>
            <thead><tr><th>Date</th><th>Time</th><th>File</th><th>Source</th><th>Family</th><th>Score</th><th>Status</th><th>Triage</th></tr></thead>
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
                  <td>{triage[a.id] ? <span className="badge teal">{TRIAGE_LABEL[triage[a.id]]}</span> : <span className="muted">-</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}