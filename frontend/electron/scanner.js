// File scanner + download guard (runs in the Electron main process).
// It walks the disk, works out WHERE each file came from (source), and sends
// batches to the UI, which scores them (demo heuristic or the FastAPI backend).
const { app, ipcMain } = require('electron');
const fs = require('fs');
const fsp = fs.promises;
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');

const SKIP_DIRS = new Set(['$recycle.bin', 'system volume information', 'node_modules', '.git', 'winsxs']);
const RISKY_EXT = new Set(['.exe', '.scr', '.bat', '.cmd', '.ps1', '.vbs', '.js', '.jar', '.msi', '.dll', '.com', '.hta', '.lnk']);

// Webmail / mail-client origins. Windows stamps downloaded files with a
// "Zone.Identifier" stream that records the page the file came from.
const MAIL_RE = /mail\.google\.com|mail-attachment\.googleusercontent\.com|outlook\.(live|office|office365)\.com|attachments\.office\.net|mail\.yahoo\.com|mail\.aol\.com|mail\.proton\.me|protonmail|mail\.zoho|webmail/i;
const MAIL_PATH_RE = /[\\/](content\.outlook|thunderbird|windows mail)[\\/]/i;

let cancel = false;
let scanning = false;
let ctxCache = null;

const qdir = () => path.join(app.getPath('userData'), 'quarantine');
const withSep = (d) => (d.endsWith(path.sep) ? d : d + path.sep);
const isUnder = (file, dirs) => dirs.some((d) => file.toLowerCase().startsWith(withSep(d).toLowerCase()));
const run = (cmd, args) =>
  new Promise((res) => execFile(cmd, args, { windowsHide: true, timeout: 10000 }, (e, out) => res(e ? '' : String(out))));

// Which drives exist, and which of them are USB / removable.
async function buildCtx() {
  if (ctxCache && Date.now() - ctxCache.at < 30000) return ctxCache;
  const fixed = [];
  const removable = [];
  if (process.platform === 'win32') {
    const out = await run('powershell', ['-NoProfile', '-Command',
      'Get-CimInstance Win32_LogicalDisk | ForEach-Object { $_.DeviceID + "," + $_.DriveType }']);
    for (const line of out.split(/\r?\n/)) {
      const [id, type] = line.trim().split(',');
      if (!id) continue;
      if (type === '3') fixed.push(id + '\\');
      if (type === '2') removable.push(id + '\\');
    }
    if (!fixed.length) fixed.push('C:\\');
  } else {
    fixed.push(os.homedir());
    const user = os.userInfo().username;
    for (const base of ['/Volumes', `/media/${user}`, `/run/media/${user}`]) {
      try { for (const n of fs.readdirSync(base)) removable.push(path.join(base, n)); } catch { /* none */ }
    }
  }
  ctxCache = { at: Date.now(), fixed, removable, downloads: app.getPath('downloads') };
  return ctxCache;
}

async function zoneInfo(file) {
  if (process.platform !== 'win32') return null;
  try {
    const t = await fsp.readFile(file + ':Zone.Identifier', 'utf8');
    const get = (k) => (t.match(new RegExp('^' + k + '=(.*)$', 'mi')) || [])[1]?.trim() || '';
    return { zoneId: Number(get('ZoneId')) || 0, host: get('HostUrl'), referrer: get('ReferrerUrl') };
  } catch { return null; }
}

// Source rules (first match wins):
//  1. came from webmail / mail client       -> email  (even if it sits in Downloads)
//  2. lives on a USB / removable drive      -> usb
//  3. lives in Downloads, or marked internet -> download
//  4. everything else                       -> local
async function sourceOf(file, ctx) {
  const z = await zoneInfo(file);
  if (MAIL_PATH_RE.test(file)) return { source: 'email', origin: 'mail client folder' };
  if (z && MAIL_RE.test(z.host + ' ' + z.referrer)) {
    return { source: 'email', origin: (z.referrer || z.host).replace(/^https?:\/\//, '').split('/')[0] };
  }
  if (isUnder(file, ctx.removable)) return { source: 'usb', origin: '' };
  if (isUnder(file, [ctx.downloads])) {
    return { source: 'download', origin: z ? (z.referrer || z.host).replace(/^https?:\/\//, '').split('/')[0] : '' };
  }
  if (z && z.zoneId >= 3) return { source: 'download', origin: (z.referrer || z.host).replace(/^https?:\/\//, '').split('/')[0] };
  return { source: 'local', origin: '' };
}

// Shannon entropy (0-8) of the first 64 KB - packed/encrypted code scores high.
async function entropy(file) {
  let fh;
  try {
    fh = await fsp.open(file, 'r');
    const buf = Buffer.alloc(65536);
    const { bytesRead } = await fh.read(buf, 0, buf.length, 0);
    if (!bytesRead) return 0;
    const c = new Array(256).fill(0);
    for (let i = 0; i < bytesRead; i++) c[buf[i]]++;
    let h = 0;
    for (const n of c) if (n) { const p = n / bytesRead; h -= p * Math.log2(p); }
    return +h.toFixed(2);
  } catch { return 0; } finally { if (fh) await fh.close().catch(() => {}); }
}

async function describe(file, ctx) {
  let st;
  try { st = await fsp.stat(file); } catch { return null; }
  if (!st.isFile()) return null;
  const ext = path.extname(file).toLowerCase();
  const { source, origin } = await sourceOf(file, ctx);
  const f = { path: file, name: path.basename(file), ext, size: st.size, mtime: st.mtimeMs, source, origin };
  if (RISKY_EXT.has(ext)) f.entropy = await entropy(file);
  return f;
}

function skipDir(full, name) {
  if (SKIP_DIRS.has(name.toLowerCase())) return true;
  if (process.platform === 'win32' && /^[a-z]:\\windows$/i.test(full)) return true;
  return full === qdir();
}

async function walk(roots, onFile) {
  const stack = [...roots];
  while (stack.length && !cancel) {
    const dir = stack.pop();
    let ents;
    try { ents = await fsp.readdir(dir, { withFileTypes: true }); } catch { continue; }
    for (const e of ents) {
      if (cancel) return;
      const full = path.join(dir, e.name);
      if (e.isSymbolicLink()) continue;
      if (e.isDirectory()) { if (!skipDir(full, e.name)) stack.push(full); }
      else if (e.isFile()) await onFile(full);
    }
  }
}

function quickRoots(ctx) {
  const roots = ['downloads', 'desktop', 'documents'].map((n) => app.getPath(n));
  roots.push(os.tmpdir());
  if (process.platform === 'win32') {
    roots.push(path.join(process.env.LOCALAPPDATA || '', 'Microsoft', 'Windows', 'INetCache', 'Content.Outlook'));
  }
  return [...roots, ...ctx.removable].filter((r) => r && fs.existsSync(r));
}

async function startScan(getWin, mode) {
  cancel = false;
  const ctx = await buildCtx();
  const roots = mode === 'full' ? [...ctx.fixed, ...ctx.removable] : quickRoots(ctx);
  let batch = [];
  let scanned = 0;
  let last = Date.now();
  const flush = (current) => {
    const win = getWin();
    if (win && !win.isDestroyed() && batch.length) win.webContents.send('scan:batch', { files: batch, scanned, current });
    batch = [];
    last = Date.now();
  };
  await walk(roots, async (file) => {
    const f = await describe(file, ctx);
    if (!f) return;
    batch.push(f);
    scanned++;
    if (batch.length >= 200 || Date.now() - last > 400) flush(file);
  });
  flush('');
  const win = getWin();
  if (win && !win.isDestroyed()) win.webContents.send('scan:done', { cancelled: cancel, scanned });
}

// Watch Downloads: every new file is described and sent to the UI as soon as
// the browser finishes writing it, so it can be scored (and quarantined) at once.
function watchDownloads(getWin) {
  const dir = app.getPath('downloads');
  const timers = new Map();
  try {
    fs.watch(dir, (_evt, name) => {
      if (!name || /\.(crdownload|part|tmp|download|opdownload)$/i.test(name)) return;
      clearTimeout(timers.get(name));
      timers.set(name, setTimeout(async () => {
        timers.delete(name);
        const f = await describe(path.join(dir, name), await buildCtx());
        const win = getWin();
        if (f && win && !win.isDestroyed()) win.webContents.send('guard:file', f);
      }, 1500));
    });
  } catch (e) { console.error('Downloads watcher failed:', e.message); }
}

// Moves (never deletes) the file to the quarantine folder; a .json note keeps the original path.
async function quarantine(file) {
  if (typeof file !== 'string') return { ok: false, error: 'bad path' };
  try {
    const st = await fsp.stat(file);
    if (!st.isFile()) return { ok: false, error: 'not a file' };
    await fsp.mkdir(qdir(), { recursive: true });
    const dest = path.join(qdir(), `${Date.now()}_${path.basename(file)}.quarantined`);
    try { await fsp.rename(file, dest); } catch { await fsp.copyFile(file, dest); await fsp.unlink(file); }
    await fsp.writeFile(dest + '.json', JSON.stringify({ original: file, time: new Date().toISOString() }, null, 2));
    return { ok: true, dest };
  } catch (e) { return { ok: false, error: e.message }; }
}

// Puts a quarantined file back where it came from (only files inside the quarantine folder).
async function restore(dest) {
  if (typeof dest !== 'string' || !dest.endsWith('.quarantined')) return { ok: false, error: 'bad path' };
  if (!path.resolve(dest).toLowerCase().startsWith(withSep(qdir()).toLowerCase())) return { ok: false, error: 'not in quarantine' };
  try {
    const meta = JSON.parse(await fsp.readFile(dest + '.json', 'utf8'));
    let target = meta.original;
    await fsp.mkdir(path.dirname(target), { recursive: true });
    if (fs.existsSync(target)) {
      const p = path.parse(target);
      target = path.join(p.dir, `${p.name} (restored)${p.ext}`);
    }
    try { await fsp.rename(dest, target); } catch { await fsp.copyFile(dest, target); await fsp.unlink(dest); }
    await fsp.unlink(dest + '.json').catch(() => {});
    return { ok: true, path: target, original: meta.original };
  } catch (e) { return { ok: false, error: e.message }; }
}

function init(getWin) {
  ipcMain.handle('scan:start', (_e, mode) => {
    if (scanning) return false;
    scanning = true;
    startScan(getWin, mode === 'full' ? 'full' : 'quick')
      .catch((e) => console.error('Scan failed:', e))
      .finally(() => { scanning = false; });
    return true;
  });
  ipcMain.handle('scan:stop', () => { cancel = true; return true; });
  ipcMain.handle('quarantine', (_e, file) => quarantine(file));
  ipcMain.handle('restore', (_e, dest) => restore(dest));
  watchDownloads(getWin);
}

module.exports = { init, describe, buildCtx, sourceOf };
