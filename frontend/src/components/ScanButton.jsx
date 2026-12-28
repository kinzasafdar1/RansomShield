import Icon from './Icon.jsx';
import { startScan, stopScan, useScan } from '../scanStore.js';

// The main call to action. variant "light" sits on dark/gradient backgrounds,
// "solid" sits on the normal page background.
export default function ScanButton({ mode = 'full', label = 'Scan now', variant = 'light', onStart }) {
  const s = useScan();

  if (s.running) {
    return (
      <button className="btn-scan stop" onClick={stopScan} disabled={s.phase === 'blocking'}>
        <Icon name="stop" size={18} />
        {s.phase === 'blocking' ? 'Blocking...' : 'Stop scan'}
      </button>
    );
  }
  return (
    <button className={`btn-scan ${variant}`} onClick={() => { startScan(mode); onStart?.(); }}>
      <Icon name={mode === 'full' ? 'scan' : 'zap'} size={20} />
      {label}
    </button>
  );
}
