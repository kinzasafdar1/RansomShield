import { useEffect, useState } from 'react';

// Animated logo shown once at launch, then hands over to the dashboard.
export default function Splash({ onDone }) {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const a = setTimeout(() => setLeaving(true), 2700);
    const b = setTimeout(onDone, 3200);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [onDone]);

  return (
    <div className={`splash ${leaving ? 'leave' : ''}`}>
      <div className="splash-logo">
        <span className="splash-ring" />
        <span className="splash-ring r2" />
        <svg viewBox="0 0 24 24" width="132" height="132" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path className="sp-shield" pathLength="1" d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          <polyline className="sp-check" pathLength="1" points="8.5 12.5 11 15 15.5 9.5" />
        </svg>
      </div>
      <h1 className="splash-name" aria-label="RansomShield">
        {'RansomShield'.split('').map((c, i) => (
          <span key={i} style={{ animationDelay: `${1.1 + i * 0.05}s` }}>{c}</span>
        ))}
      </h1>
      <p className="splash-tag">Hybrid ransomware detection</p>
      <div className="splash-bar"><span /></div>
    </div>
  );
}
