import { useEffect, useRef, useState } from 'react';

export function useCountUp(target, { duration = 900, decimals = 0 } = {}) {
  const [v, setV] = useState(0);
  const raf = useRef();
  useEffect(() => {
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { setV(target); return undefined; }
    const t0 = performance.now();
    const tick = (t) => {
      const k = Math.min((t - t0) / duration, 1);
      setV(target * (1 - Math.pow(1 - k, 3)));   // ease-out
      if (k < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [target, duration]);
  return decimals ? v.toFixed(decimals) : Math.round(v).toLocaleString();
}

export default function CountUp({ value, decimals = 0, duration }) {
  const text = useCountUp(value, { decimals, duration });
  return <>{text}</>;
}
