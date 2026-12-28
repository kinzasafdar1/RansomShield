const { app, BrowserWindow, shell } = require('electron');
const { spawn } = require('child_process');
const path = require('path');

let backend = null;
let mainWin = null;

// Optional: start the Python (FastAPI) backend together with the app.
// Run with START_BACKEND=1 after the backend exists in ../backend (main.py).
function startBackend() {
  if (process.env.START_BACKEND !== '1') return;
  backend = spawn(
    'python',
    ['-m', 'uvicorn', 'main:app', '--host', '127.0.0.1', '--port', '8000'],
    { cwd: path.join(__dirname, '..', '..', 'backend'), stdio: 'inherit' }
  );
  backend.on('error', (e) => console.error('Backend failed to start:', e.message));
}

function createWindow() {
  const win = mainWin = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1000,
    minHeight: 640,
    title: 'RansomShield',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    win.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
}

app.whenReady().then(() => {
  startBackend();
  createWindow();
  require('./scanner').init(() => mainWin);
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('before-quit', () => {
  if (backend) backend.kill();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
