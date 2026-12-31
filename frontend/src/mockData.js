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

// Extra fields for the detection report (US-19). Optional in the alert format.
// The hashes are placeholders for the demo, not real file hashes.
const reportDetails = {
  1042: {
    sha256: '4c011ab8a3c55ffc1831b902c094f7332f1be534a9ac09621cfe359afcaa2ed6',
    fileSize: 482304, fileType: 'PE executable (.exe)', path: 'E:\\invoice_scan.exe',
    timeline: [
      { time: '10:41:52', event: 'File appeared from a USB drive and was scanned' },
      { time: '10:41:54', event: 'Static analysis: packed code section and encryption APIs found' },
      { time: '10:42:01', event: 'Sandbox run: rapid file changes (140 per second)' },
      { time: '10:42:03', event: 'A decoy file was touched' },
      { time: '10:42:04', event: 'File quarantined, process killed, network blocked' },
      { time: '10:42:09', event: 'Rollback restored 42 of 45 files' },
    ],
    recommendations: ['Check the 3 files that were not restored', 'Scan the USB drive before reuse', 'Review other files from the same drive'],
  },
  1041: {
    sha256: 'c6d8656cbed56c7c972ef1c60b11693b2fd63854acf870d84df9b62dd88c89c4',
    fileSize: 96256, fileType: 'Word document with macros (.docm)', path: 'C:\\Users\\Public\\Downloads\\resume_final.docm',
    timeline: [
      { time: '10:31:10', event: 'File arrived as an email attachment' },
      { time: '10:31:12', event: 'Static analysis: macro with a shell command' },
      { time: '10:31:18', event: 'Sandbox run: attempted to start a script' },
      { time: '10:31:19', event: 'File quarantined' },
    ],
    recommendations: ['Warn the recipient about the sender', 'Block the sender address if it is unknown'],
  },
  1040: {
    sha256: '11686226d1c98e98580f66cf964f40352df1a22b1bdef7d8da7e7476bc1c83aa',
    fileSize: 1553408, fileType: 'PE executable (.exe)', path: 'C:\\Users\\Admin\\Downloads\\setup_7zip.exe',
    timeline: [
      { time: '10:12:03', event: 'File downloaded and scanned' },
      { time: '10:12:04', event: 'Static analysis: valid signature, low entropy' },
      { time: '10:12:04', event: 'Allowed. No sandbox run needed' },
    ],
    recommendations: ['No action needed'],
  },
  1039: {
    sha256: '55a5969e906b6ad8733e6124c8857ba3e27379c74ad5578023428ca157daea79',
    fileSize: 733184, fileType: 'PE executable (.exe)', path: 'E:\\update_helper.exe',
    timeline: [
      { time: '09:57:40', event: 'File appeared from a USB drive and was scanned' },
      { time: '09:57:44', event: 'Static analysis: encryption APIs imported' },
      { time: '09:57:52', event: 'Sandbox run: shadow copy deletion command, many files renamed' },
      { time: '09:57:55', event: 'File quarantined, process killed, network blocked' },
      { time: '09:58:01', event: 'Rollback restored 18 of 18 files' },
    ],
    recommendations: ['Scan the USB drive before reuse', 'Check backups are intact'],
  },
};
alerts.forEach((a) => Object.assign(a, reportDetails[a.id]));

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