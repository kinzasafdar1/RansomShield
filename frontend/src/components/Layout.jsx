import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import Icon from './Icon.jsx';
import { getAlerts, subscribeAlerts, USE_MOCK } from '../api.js';
import { startGuard } from '../scanStore.js';

const links = [
  { to: '/', label: 'Dashboard', icon: 'home', end: true },
  { to: '/alerts', label: 'Alerts', icon: 'bell', badge: true },
  { to: '/scans', label: 'Scans', icon: 'file' },
  { to: '/decoys', label: 'Decoys', icon: 'lock' },
];

export default function Layout() {
  const [open, setOpen] = useState(0);
  const loc = useLocation();

  useEffect(() => {
    getAlerts().then((a) => setOpen(a.filter((x) => x.status !== 'allowed').length)).catch(() => {});
    return subscribeAlerts((a) => {
      if (a.status !== 'allowed') {
        setOpen((n) => n + 1);
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('RansomShield', { body: `${a.file} was blocked (score ${a.score.toFixed(2)})` });
        }
      }
    });
  }, []);

  useEffect(() => startGuard(), []);

  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission();
  }, []);

  return (
    <div className="app">
      <aside className="side">
        <div className="brand"><span className="brand-ico"><Icon name="shield" size={22} /></span>RansomShield</div>
        <nav className="nav">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => (isActive ? 'active' : '')}>
              <Icon name={l.icon} />
              {l.label}
              {l.badge && open > 0 && <span className="count" key={open}>{open}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="side-foot">
          <span className="mode">
            <span className={`dot live ${USE_MOCK ? 'demo' : ''}`} />
            {USE_MOCK ? 'Demo data' : 'Backend connected'}
          </span>
        </div>
      </aside>
      <main className="main"><div className="page" key={loc.pathname}><Outlet /></div></main>
    </div>
  );
}
