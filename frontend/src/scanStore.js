import { useSyncExternalStore } from 'react';
import { scoreBatch } from './api.js';

const bridge = window.ransomshield; // only exists inside Electron
const ALLOW_KEY = 'rs-allowed-paths';
const SOURCES = ['download', 'email', 'usb', 'local'];

// Any file scoring at or above this is suspicious and is blocked automatically.
export const BLOCK_AT = 0.5;

const fresh = () => ({
  running: false, phase: 'idle', mode: null, scanned: 0, current: '', error: '',
  bySource: { download: 0, email: 0, usb: 0, local: 0 }, flagged: [],
  blocked: 0, failed: 0, toBlock: 0,
  startedAt: 0, finishedAt: 0, cancelled: false,
});

let state = fresh();
let pending = 0;
let doneFlag = false;
let finishing = false;
let queue = []; // every suspicious file found in this scan (not capped, unlike the table)
let offs = [];
let seq = 5000;
const subs = new Set();

const emit = (patch) => { state = { ...state, ...patch }; subs.forEach((f) => f()); };
const subscribe = (f) => { subs.add(f); return () => subs.delete(f); };
export const useScan = () => useSyncExternalStore(subscribe, () => state);
export { SOURCES };

// Files the user restored from quarantine are remembered so they are not blocked again.
const key = (p) => String(p || '').toLowerCase();
function readAllowed() {
  try { return new Set(JSON.parse(localStorage.getItem(ALLOW_KEY) || '[]')); } catch { return new Set(); }
}
let allowed = readAllowed();
const isAllowed = (p) => allowed.has(key(p));
function allow(...paths) {
  paths.forEach((p) => allowed.add(key(p)));
  try { localStorage.setItem(ALLOW_KEY, JSON.stringify([...allowed])); } catch { /* ignore */ }
}

function addFlagged(items) {
  emit({ flagged: [...items, ...state.flagged].slice(0, 1000) });
}

function notify(body) {
  if ('Notification' in window && Notification.permission === 'granted') new Notification('RansomShield', { body });
}

async function onBatch(d) {
  pending++;
  try {
    const scored = await scoreBatch(d.files);
    const bySource = { ...state.bySource };
    const hits = [];
    for (const f of scored) {
      bySource[f.source] = (bySource[f.source] || 0) + 1;
      if (f.score >= BLOCK_AT && !isAllowed(f.path)) hits.push({ ...f, id: `S-${++seq}`, verdict: 'flagged' });
    }
    emit({ bySource, scanned: Math.max(state.scanned, d.scanned), current: d.current });
    if (hits.length) { queue.push(...hits); addFlagged(hits); }
  } catch (e) {
    emit({ error: e.message || 'Scoring failed' });
  } finally {
    pending--;
    maybeFinish();
  }
}

// Scan is over: block everything suspicious without asking, then finish.
async function blockAll() {
  const items = queue;
  queue = [];
  if (!items.length || !bridge?.quarantine) return;
  emit({ phase: 'blocking', toBlock: items.length, blocked: 0, failed: 0, current: '' });
  const results = new Map();
  let blocked = 0;
  let failed = 0;
  for (const it of items) {
    const r = await bridge.quarantine(it.path);
    if (r?.ok) { blocked++; results.set(it.id, { verdict: 'quarantined', dest: r.dest }); }
    else { failed++; results.set(it.id, { verdict: 'failed' }); }
    emit({ blocked, failed, current: it.path });
  }
  emit({ flagged: state.flagged.map((x) => (results.has(x.id) ? { ...x, ...results.get(x.id) } : x)) });
  if (blocked) notify(`${blocked} suspicious file${blocked === 1 ? '' : 's'} blocked and moved to quarantine.`);
}

async function maybeFinish() {
  if (!doneFlag || pending > 0 || finishing) return;
  finishing = true;
  offs.forEach((o) => o());
  offs = [];
  try { await blockAll(); } catch (e) { emit({ error: e.message || 'Blocking failed' }); }
  finishing = false;
  emit({ running: false, phase: 'idle', current: '', finishedAt: Date.now() });
}

export async function startScan(mode = 'quick') {
  if (state.running) return;
  if (!bridge?.startScan) {
    emit({ ...fresh(), error: 'Scanning needs the desktop app (run npm run dev).' });
    return;
  }
  pending = 0;
  doneFlag = false;
  finishing = false;
  queue = [];
  emit({ ...fresh(), running: true, phase: 'scanning', mode, startedAt: Date.now() });
  offs = [
    bridge.onScanBatch(onBatch),
    bridge.onScanDone((d) => { doneFlag = true; emit({ cancelled: !!d.cancelled }); maybeFinish(); }),
  ];
  const ok = await bridge.startScan(mode);
  if (!ok) emit({ running: false, phase: 'idle' });
}

export const stopScan = () => bridge?.stopScan?.();

// Undo a block (for a false positive). The file is allow-listed so it is not blocked again.
export async function restoreFile(item) {
  if (!item.dest) return { ok: false };
  const r = await bridge?.restore?.(item.dest);
  if (r?.ok) {
    allow(item.path, r.path, r.original);
    emit({ flagged: state.flagged.map((x) => (x.id === item.id ? { ...x, verdict: 'restored' } : x)) });
  }
  return r;
}

// Downloads guard: every new file in Downloads is scored the moment it lands
// and blocked at once if it looks suspicious (from any source).
export function startGuard() {
  if (!bridge?.onGuardFile) return () => {};
  return bridge.onGuardFile(async (file) => {
    try {
      if (isAllowed(file.path)) return;
      const [f] = await scoreBatch([file]);
      if (f.score < BLOCK_AT) return;
      const item = { ...f, id: `S-${++seq}`, verdict: 'flagged' };
      const r = await bridge.quarantine(f.path);
      if (r?.ok) { item.verdict = 'quarantined'; item.dest = r.dest; } else item.verdict = 'failed';
      addFlagged([item]);
      notify(`${f.name} from ${f.source}${f.origin ? ` (${f.origin})` : ''} ${r?.ok ? 'was blocked and quarantined' : 'looks suspicious'} (score ${f.score.toFixed(2)})`);
    } catch { /* ignore */ }
  });
}
