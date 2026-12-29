import * as mock from './mockData';

const BASE = 'http://127.0.0.1:8000';
const WS = 'ws://127.0.0.1:8000/ws/alerts';
export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';

const wait = (v, ms = 150) => new Promise((r) => setTimeout(() => r(v), ms));

async function http(path, options) {
  const res = await fetch(BASE + path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) throw new Error(`${path} failed (${res.status})`);
  return res.json();
}

export const getStats = () => (USE_MOCK ? wait(mock.stats) : http('/stats'));
export const getAlerts = () => (USE_MOCK ? wait(mock.alerts) : http('/alerts'));
export const getAlert = (id) =>
  USE_MOCK
    ? wait(mock.alerts.find((a) => String(a.id) === String(id)))
    : http(`/alerts/${id}/explain`);
export const getScans = () => (USE_MOCK ? wait(mock.scans) : http('/scans'));
export const getDecoys = () => (USE_MOCK ? wait(mock.decoys) : http('/decoys'));
export const rollback = (id) =>
  USE_MOCK ? wait({ ok: true }, 600) : http(`/rollback/${id}`, { method: 'POST' });

// Live alerts. Returns an unsubscribe function.
export function subscribeAlerts(onAlert) {
  if (USE_MOCK) {
    let n = 1043;
    const t = setInterval(() => {
      const malicious = Math.random() > 0.5;
      onAlert({
        id: n++, file: malicious ? 'payload_' + n + '.exe' : 'document_' + n + '.pdf',
        source: ['usb', 'email', 'download'][n % 3],
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        date: mock.today(),
        score: malicious ? 0.93 : 0.05, pStatic: 0.5, pDynamic: null, decoyHit: false,
        family: malicious ? 'Ryuk' : null, familyConf: malicious ? 0.66 : null,
        status: malicious ? 'quarantined' : 'allowed',
        reasons: [{ text: malicious ? 'Rapid file changes' : 'Low entropy', value: malicious ? 0.3 : -0.1 }],
        response: { quarantined: malicious, processKilled: malicious, networkBlocked: malicious, restored: 0, total: 0 },
      });
    }, 20000);
    return () => clearInterval(t);
  }
  const ws = new WebSocket(WS);
  ws.onmessage = (e) => onAlert(JSON.parse(e.data));
  return () => ws.close();
}

// ---------- file scoring (used by Scan now + the Downloads guard) ----------
// Demo heuristic. With a real backend, POST /scan/batch must return an array
// (same order as the request) of { score } - that is where the ML model plugs in.
const EXEC = new Set(['.exe', '.scr', '.bat', '.cmd', '.ps1', '.vbs', '.js', '.jar', '.msi', '.dll', '.com', '.hta', '.lnk']);
const MACRO = new Set(['.docm', '.xlsm', '.pptm']);
const RANSOM = /\.(locked|encrypted|crypt|lockbit|ryk|conti)$|decrypt|how_to_recover|readme_restore/i;
const DOUBLE = /\.(pdf|docx?|xlsx?|pptx?|jpe?g|png|txt|zip)\.(exe|scr|bat|cmd|js|vbs|com|lnk)$/i;

function heuristic(f) {
  let s = 0.02;
  if (RANSOM.test(f.name)) s += 0.75;
  if (DOUBLE.test(f.name)) s += 0.65;
  if (EXEC.has(f.ext)) s += 0.2;
  if (MACRO.has(f.ext)) s += 0.35;
  if (f.entropy > 7.5 && EXEC.has(f.ext)) s += 0.15;
  if (s > 0.2 && f.source !== 'local') s += 0.15;
  return Math.min(0.99, +s.toFixed(2));
}

export async function scoreBatch(files) {
  if (USE_MOCK) return files.map((f) => ({ ...f, score: heuristic(f) }));
  const res = await http('/scan/batch', { method: 'POST', body: JSON.stringify({ files }) });
  return files.map((f, i) => ({ ...f, score: res[i].score }));
}
