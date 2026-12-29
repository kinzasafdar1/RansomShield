import { useEffect, useState } from 'react';

export default function ShapBars({ reasons }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setOn(true), 60);   // bars grow from 0 after mount
    return () => clearTimeout(t);
  }, []);
  const max = Math.max(...reasons.map((r) => Math.abs(r.value)), 0.01);
  return (
    <div className="shap">
      {reasons.map((r, i) => (
        <div className="shap-row" key={r.text}>
          <div className="top">
            <span>{r.text}</span>
            <span className="muted mono">{r.value > 0 ? '+' : ''}{r.value.toFixed(2)}</span>
          </div>
          <div className="shap-track">
            <div className={`shap-bar ${r.value >= 0 ? 'pos' : 'neg'}`}
              style={{ width: on ? `${(Math.abs(r.value) / max) * 100}%` : '0%', transitionDelay: `${i * 90}ms` }} />
          </div>
        </div>
      ))}
    </div>
  );
}
