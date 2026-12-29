import { useEffect, useState } from 'react';
import CountUp from './CountUp.jsx';

export default function ScoreRing({ score, size = 190 }) {
  const r = 78;
  const c = 2 * Math.PI * r;
  const [shown, setShown] = useState(0);
  useEffect(() => {
    setShown(0);
    const t = setTimeout(() => setShown(score), 60);   // lets the arc animate from 0
    return () => clearTimeout(t);
  }, [score]);
  const color = score >= 0.5 ? 'var(--red)' : 'var(--green)';
  return (
    <svg width={size} height={size} viewBox="0 0 190 190" role="img" aria-label={`Unified confidence score ${score.toFixed(2)}`}>
      <circle cx="95" cy="95" r={r} fill="none" stroke="var(--line)" strokeWidth="14" />
      <circle cx="95" cy="95" r={r} fill="none" stroke={color} strokeWidth="14" strokeLinecap="round"
        strokeDasharray={`${c * shown} ${c}`} transform="rotate(-90 95 95)"
        style={{ transition: 'stroke-dasharray 1.1s cubic-bezier(.2,.8,.2,1)', filter: `drop-shadow(0 0 6px ${color})` }} />
      <text x="95" y="100" textAnchor="middle" fontSize="42" fontWeight="600" fill="var(--ink)"><CountUp value={score} decimals={2} duration={1100} /></text>
      <text x="95" y="124" textAnchor="middle" fontSize="12" fill="var(--ink-2)">confidence</text>
    </svg>
  );
}
