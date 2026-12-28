import { useEffect, useState } from 'react';
import { getScans } from '../api.js';
import { ScoreBadge, StatusBadge, Source } from '../components/Badge.jsx';
import Icon from '../components/Icon.jsx';
import ScanButton from '../components/ScanButton.jsx';
import { useScan, startScan, restoreFile, SOURCES } from '../scanStore.js';

export default function Scans() {
  const [history, setHistory] = useState([]);
  const s = useScan();
  useEffect(() => { getScans().then(setHistory).catch(() => {}); }, []);

  const started = s.startedAt > 0;
  const blocking = s.phase === 'blocking';
  const secs = started ? Math.round(((s.finishedAt || Date.now()) - s.startedAt) / 1000) : 0;

  let label = 'Scan finished';
  if (s.running) label = blocking ? 'Blocking threats' : `${s.mode === 'full' ? 'Full' : 'Quick'} scan running`;
  else if (s.cancelled) label = 'Scan stopped';

  return (
    <>
      <div className="page-head">
        <div><h1>Scans</h1><p className="sub">Scan the whole PC. Suspicious files are blocked automatically.</p></div>
        <div className="row">
          {!s.running && (
            <button className="btn pill" onClick={() => startScan('quick')}><Icon name="zap" size={16} /> Quick scan</button>
          )}
          <ScanButton mode="full" label="Scan now (full PC)" variant="solid" />
        </div>
      </div>

      {s.error && <div className="toast-row">{s.error}</div>}

      {started && (
        <div className="card scan-card">
          <div className="scan-top">
            <div>
              <div className="label muted">{label}</div>
              <div className="scan-count">{s.scanned.toLocaleString()} <span className="muted">files, {secs}s</span></div>
            </div>
            <div className="muted">{s.flagged.length} suspicious, {s.blocked} blocked</div>
          </div>
          <div className={`bar ${s.running ? '' : 'done'}`}><span /></div>
          <div className="path">{s.running ? s.current || 'Starting...' : 'Done'}</div>
          <div className="src-grid">
            {SOURCES.map((k) => (
              <div key={k} className="src-tile">
                <Source source={k} />
                <div className="src-num">{s.bySource[k].toLocaleString()}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card">
        <div className="row between">
          <h2>Suspicious files</h2>
          <span className="auto-note"><Icon name="shield" size={16} /> Auto-block is on</span>
        </div>
        {s.flagged.length === 0 ? (
          <div className="empty">{started ? 'Nothing suspicious found so far.' : 'Press "Scan now" to check every file on this PC.'}</div>
        ) : (
          <table>
            <thead><tr><th>File</th><th>Source</th><th>Score</th><th>Verdict</th><th /></tr></thead>
            <tbody>
              {s.flagged.slice(0, 200).map((f) => (
                <tr key={f.id}>
                  <td><div className="file">{f.name}</div><div className="path" title={f.path}>{f.path}</div></td>
                  <td><Source source={f.source} />{f.origin && <div className="muted">{f.origin}</div>}</td>
                  <td><ScoreBadge score={f.score} /></td>
                  <td><StatusBadge status={f.verdict} /></td>
                  <td>
                    {f.verdict === 'quarantined' && f.dest && (
                      <button className="btn pill" title="Put this file back (false positive)" onClick={() => restoreFile(f)}>
                        <Icon name="restore" size={14} /> Restore
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="card" style={{ marginTop: 14 }}>
        <h2>History</h2>
        <table>
          <thead><tr><th>ID</th><th>File</th><th>Source</th><th>Path</th><th>Time</th><th>Score</th><th>Verdict</th></tr></thead>
          <tbody>
            {history.map((h) => (
              <tr key={h.id}>
                <td className="mono">{h.id}</td>
                <td className="file">{h.file}</td>
                <td><Source source={h.source} /></td>
                <td>{h.path}</td>
                <td className="mono">{h.ms ? (h.ms >= 1000 ? `${(h.ms / 1000).toFixed(1)} s` : `${h.ms} ms`) : '-'}</td>
                <td><ScoreBadge score={h.score} /></td>
                <td><StatusBadge status={h.verdict} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
