const { contextBridge, ipcRenderer } = require('electron');

const listen = (channel) => (cb) => {
  const h = (_e, data) => cb(data);
  ipcRenderer.on(channel, h);
  return () => ipcRenderer.removeListener(channel, h);
};

contextBridge.exposeInMainWorld('ransomshield', {
  platform: process.platform,
  startScan: (mode) => ipcRenderer.invoke('scan:start', mode),
  stopScan: () => ipcRenderer.invoke('scan:stop'),
  quarantine: (file) => ipcRenderer.invoke('quarantine', file),
  restore: (dest) => ipcRenderer.invoke('restore', dest),
  onScanBatch: listen('scan:batch'),
  onScanDone: listen('scan:done'),
  onGuardFile: listen('guard:file'),
});
