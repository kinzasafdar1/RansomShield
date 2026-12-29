import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getAlert, rollback } from '../api.js';
import { StatusBadge, Source } from '../components/Badge.jsx';
import ScoreRing from '../components/ScoreRing.jsx';
import ShapBars from '../components/ShapBars.jsx';
import Icon from '../components/Icon.jsx';
import { loadTriage, setTriage } from '../triage.js';

const formatSize = (bytes) => {
  if (bytes == null) return '-';
  if (bytes < 1024) return `${bytes} bytes`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

function Step({ done, children }) {
  return (
    <li>
      <span className={`tick ${done ? '' : 'off'}`}>{done && <Icon name="check" size={13} />}</span>
      {children}
    </li>
  );
}

function Field({ label, children }) {
  return (
    <div style={{ padding: '8px 0', borderBottom: '1px solid var(--line)' }}>
      <div className="muted" style={{ fontSize: 12 }}>{label}</div>
      <div style={{ wordBreak: 'break-all' }}>{children}</div>
    </div>
  );
}

export default function AlertDetail() {
  const { id } = useParams();
  const [a, setA] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [mark, setMark] = useState(() => loadTriage()[id]);
  const [copied, setCopied] = useState(false);

  useEffect(() => { getAlert(id).then(setA).catch(() => setMsg("Couldn't load this alert.")); }, [id]);

  if (msg && !a) return <div className="toast-row">{msg}</div>;
  if (!a) return <p className="muted">Loading…</p>;

  const r = a.response;
  const remaining = r.total - r.restored;
  const top = [...a.reasons].sort((x, y) => Math.abs(y.value) - Math.abs(x.value))[0];
  const summary = `${a.score >= 0.5 ? 'Blocked' : 'Allowed'} with a score of ${a.score.toFixed(2)}. Biggest factor: ${top ? top.text.toLowerCase() : 'none'}.`;

  const choose = (value) => { setTriage(a.id, value); setMark(value); };

  const copyHash = async () => {
    try {
      await navigator.clipboard.writeText(a.sha256);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard not available */
    }
  };

  const restore = async () => {
    setBusy(true);
    try {
      await rollback(a.id);
      setA({ ...a, response: { ...r, restored: r.total } });
      setMsg('Files restored');
    } catch {
      setMsg("Couldn't restore files. Try again.");
    }
    setBusy(false);
  };

  const exportReport = () => {
    const blob = new Blob([JSON.stringify(a, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `alert-${a.id}.json`;
    link.click();
  };

  return (
    <>
      <Link to="/alerts" className="back">Back to alerts</Link>
      <div className="page-head">
        <div>
          <h1>{a.file}</h1>
          <p className="sub"><Source source={a.source} /> &nbsp;on {a.date ? a.date + ' at ' : 'at '}{a.time}{a.family ? ` , ${a.family} family (${Math.round(a.familyConf * 100)}%)` : ''}</p>
        </div>
        <StatusBadge status={a.status} />
      </div>

      <p className="muted" style={{ marginBottom: 14 }}>{summary}</p>

      <div className="detail">
        <div style={{ display: 'grid', gap: 14, alignContent: 'start' }}>
          <div className="card ring-wrap">
            <ScoreRing score={a.score} />
            <div className="parts">
              <div><div className="k">Static</div><div className="v">{a.pStatic.toFixed(2)}</div></div>
              <div><div className="k">Dynamic</div><div className="v">{a.pDynamic == null ? '-' : a.pDynamic.toFixed(2)}</div></div>
              <div><div className="k">Decoy</div><div className="v">{a.decoyHit ? 'Hit' : 'None'}</div></div>
            </div>
          </div>

          <div className="card">
            <h2>File details</h2>
            <Field label="File name">{a.file}</Field>
            <Field label="File type">{a.fileType || '-'}</Field>
            <Field label="File size">{formatSize(a.fileSize)}</Field>
            <Field label="Location">{a.path ? <span className="mono">{a.path}</span> : '-'}</Field>
            <Field label="SHA-256">
              {a.sha256 ? (
                <>
                  <span className="mono">{a.sha256}</span>{' '}
                  <button className="btn" onClick={copyHash}>{copied ? 'Copied' : 'Copy'}</button>
                </>
              ) : '-'}
            </Field>
          </div>
        </div>

        <div style={{ display: 'grid', gap: 14, alignContent: 'start' }}>
          <div className="card">
            <h2>Why it was flagged</h2>
            <p className="muted" style={{ marginBottom: 10 }}>Red bars raise the score. The other bars lower it. A longer bar means a bigger effect.</p>
            <ShapBars reasons={a.reasons} />
          </div>
          <div className="card">
            <h2>Triage</h2>
            <p className="muted" style={{ marginBottom: 10 }}>
              {mark ? `Marked as ${mark === 'reviewed' ? 'reviewed' : 'a false positive'}.` : 'Not reviewed yet.'}
            </p>
            <div className="row">
              <button className={`btn ${mark === 'reviewed' ? 'primary' : ''}`} onClick={() => choose('reviewed')}>Mark reviewed</button>
              <button className={`btn ${mark === 'false_positive' ? 'primary' : ''}`} onClick={() => choose('false_positive')}>False positive</button>
              {mark && <button className="btn" onClick={() => choose(null)}>Clear</button>}
            </div>
          </div>
          <div className="card">
            <h2>Automated response</h2>
            <ul className="steps">
              <Step done={r.quarantined}>File quarantined</Step>
              <Step done={r.processKilled}>Process killed</Step>
              <Step done={r.networkBlocked}>Network access blocked</Step>
              <Step done={r.total > 0 && remaining === 0}>
                {r.total === 0 ? 'Rollback not needed' : `Rollback: ${r.restored} of ${r.total} files restored`}
              </Step>
            </ul>
            {msg && <p className="muted" style={{ marginTop: 10 }}>{msg}</p>}
            <div className="row" style={{ marginTop: 14 }}>
              {remaining > 0 && <button className="btn primary" onClick={restore} disabled={busy}>{busy ? 'Restoring…' : 'Restore remaining files'}</button>}
              <button className="btn" onClick={exportReport}>Export report</button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}