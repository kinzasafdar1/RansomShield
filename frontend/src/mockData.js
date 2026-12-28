// Today's date, shown beside each alert's time (sample data is always dated 'now').
export const today = () => new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

// Alert shape = the contract between frontend and FastAPI backend.
export const alerts = [
  {
    id: 1042, file: 'invoice_scan.exe', source: 'usb', time: '10:42', date: today(),
    score: 0.96, pStatic: 0.58, pDynamic: 0.91, decoyHit: true,
    family: 'LockBit', familyConf: 0.82, status: 'quarantined',
    reasons: [
      { text: 'Touched a decoy file', value: 0.31 },
      { text: 'Rapid file changes (140 per second)', value: 0.24 },
      { text: 'Tried to delete backups', value: 0.19 },
      { text: 'Packed code section (entropy 7.8)', value: 0.12 },
      { text: 'Signed by a known publisher', value: -0.05 },
    ],
    response: { quarantined: true, processKilled: true, networkBlocked: true, restored: 42, total: 45 },
  },
  {
    id: 1041, file: 'resume_final.docm', source: 'email', time: '10:31', date: today(),
    score: 0.88, pStatic: 0.47, pDynamic: 0.93, decoyHit: false,
    family: null, familyConf: null, status: 'quarantined',
    reasons: [
      { text: 'Macro with shell command', value: 0.31 },
      { text: 'High entropy embedded object', value: 0.09 },
      { text: 'Known sender domain', value: -0.04 },
    ],
    response: { quarantined: true, processKilled: true, networkBlocked: true, restored: 0, total: 0 },
  },
  {
    id: 1040, file: 'setup_7zip.exe', source: 'download', time: '10:12', date: today(),
    score: 0.04, pStatic: 0.04, pDynamic: null, decoyHit: false,
    family: null, familyConf: null, status: 'allowed',
    reasons: [
      { text: 'Valid digital signature', value: -0.21 },
      { text: 'Low section entropy', value: -0.11 },
    ],
    response: { quarantined: false, processKilled: false, networkBlocked: false, restored: 0, total: 0 },
  },
  {
    id: 1039, file: 'update_helper.exe', source: 'usb', time: '09:58', date: today(),
    score: 0.91, pStatic: 0.88, pDynamic: 0.9, decoyHit: false,
    family: 'Conti', familyConf: 0.71, status: 'quarantined',
    reasons: [
      { text: 'Shadow copy deletion command', value: 0.28 },
      { text: 'Many files renamed with new extension', value: 0.22 },
      { text: 'Imports encryption APIs', value: 0.14 },
    ],
    response: { quarantined: true, processKilled: true, networkBlocked: true, restored: 18, total: 18 },
  },
];

export const stats = {
  scanned: 1284, blocked: 7, decoys: 24, avgScanSec: 1.8, status: 'protected',
  perHour: [
    { h: '06', scans: 40 }, { h: '07', scans: 75 }, { h: '08', scans: 160 },
    { h: '09', scans: 240 }, { h: '10', scans: 310 }, { h: '11', scans: 280 },
    { h: '12', scans: 179 },
  ],
};

export const scans = [
  { id: 'S-2201', file: 'report_q3.xlsx', source: 'email', path: 'static', ms: 42, verdict: 'allowed', score: 0.02 },
  { id: 'S-2200', file: 'invoice_scan.exe', source: 'usb', path: 'static + sandbox', ms: 2650, verdict: 'quarantined', score: 0.96 },
  { id: 'S-2199', file: 'photo_001.jpg', source: 'usb', path: 'static', ms: 18, verdict: 'allowed', score: 0.01 },
  { id: 'S-2198', file: 'resume_final.docm', source: 'email', path: 'static + sandbox', ms: 2410, verdict: 'quarantined', score: 0.88 },
  { id: 'S-2197', file: 'setup_7zip.exe', source: 'download', path: 'static', ms: 65, verdict: 'allowed', score: 0.04 },
];

export const decoys = [
  { folder: 'C:\\Users\\Public\\Documents', count: 6, lastTouched: null },
  { folder: 'C:\\Users\\Admin\\Desktop', count: 5, lastTouched: null },
  { folder: 'D:\\Shared\\Finance', count: 8, lastTouched: '10:42 (invoice_scan.exe)' },
  { folder: 'E:\\ (USB)', count: 5, lastTouched: null },
];
