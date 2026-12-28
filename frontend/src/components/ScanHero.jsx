import { useNavigate } from 'react-router-dom';
import Icon from './Icon.jsx';
import ScanButton from './ScanButton.jsx';
import { useScan, startScan } from '../scanStore.js';

// Big scan card at the top of the dashboard: start, live progress, and result.
export default function ScanHero() {
  const nav = useNavigate();
  const s = useScan();
  const finished = !s.running && s.finishedAt > 0;
  const blocking = s.phase === 'blocking';

  let title = 'Scan your PC';
  let sub = 'Checks every file and automatically blocks anything suspicious. No clicks needed.';
  if (s.running && !blocking) {
    title = `Scanning... ${s.scanned.toLocaleString()} files`;
    sub = s.current || 'Starting...';
  } else if (blocking) {
    title = `Blocking threats... ${s.blocked + s.failed} of ${s.toBlock}`;
    sub = s.current || 'Moving suspicious files to quarantine';
  } else if (finished) {
    title = s.blocked ? `${s.blocked} threat${s.blocked === 1 ? '' : 's'} blocked` : 'Your PC looks clean';
    sub = `${s.scanned.toLocaleString()} files checked${s.cancelled ? ' (scan stopped early)' : ''}${s.failed ? `, ${s.failed} could not be blocked` : ''}.`;
  }

  return (
    <section className={`scan-hero ${s.running ? 'running' : ''} ${finished && s.blocked ? 'found' : ''}`}>
      <div className="radar">
        <span className="sweep" />
        <Icon name={finished && !s.blocked ? 'check' : 'shield'} size={38} />
      </div>

      <div className="hero-body">
        <div className="hero-title">{title}</div>
        <div className={`hero-sub ${s.running ? 'path-line' : ''}`}>{sub}</div>
        {s.running && <div className="bar"><span /></div>}
        {s.error && <div className="hero-err">{s.error}</div>}
      </div>

      <div className="hero-actions">
        <ScanButton mode="full" label={finished ? 'Scan again' : 'Scan now'} />
        {!s.running && (
          <button className="btn-ghost-light" onClick={() => startScan('quick')}>
            <Icon name="zap" size={16} /> Quick scan
          </button>
        )}
        {(s.running || finished) && (
          <button className="btn-ghost-light" onClick={() => nav('/scans')}>View details</button>
        )}
      </div>
    </section>
  );
}
