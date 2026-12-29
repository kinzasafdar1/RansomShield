# RansomShield Desktop (Electron + React)

Frontend for the RansomShield FYP. The backend stays exactly as in the proposal:
Python (FastAPI), MongoDB, scikit-learn, SHAP. This app only talks to it over HTTP and WebSocket.

## Run (demo data, no backend needed)
    npm install
    npm run dev          # opens the Electron window with hot reload

## Build a Windows installer
    npm run dist

## Connect the real backend later
1. Copy `.env.example` to `.env` and set `VITE_USE_MOCK=false`.
2. Start FastAPI on http://127.0.0.1:8000 (bind to 127.0.0.1 only).
3. Optional: put the backend in `../backend` (main.py) and run with `START_BACKEND=1` so Electron starts it for you.

## Endpoints the UI expects
| Method | Path | Returns |
|---|---|---|
| GET | /stats | scanned, blocked, decoys, avgScanSec, status, perHour[] |
| GET | /alerts | list of alerts |
| GET | /alerts/{id}/explain | one alert with reasons (SHAP) and response |
| POST | /rollback/{id} | { ok: true } |
| WS | /ws/alerts | pushes one alert JSON per message |
| GET | /scans, /decoys | lists |
| POST | /scan/batch | body `{files:[{path,name,ext,size,source,origin,entropy}]}` -> `[{score}]` in the same order (needed when `VITE_USE_MOCK=false`) |

Alert shape: see `src/mockData.js` (id, file, source, time, score, pStatic, pDynamic,
decoyHit, family, familyConf, status, reasons[{text,value}], response{...}).
Enable CORS for http://localhost:5173 in FastAPI during development.

## Structure
    electron/   main process (window, optional backend start) + preload
    src/api.js  one place that switches between mock data and FastAPI
    src/pages/  Dashboard, Alerts, AlertDetail, Scans, Decoys
    src/components/  Layout, Badge, ScoreRing, ShapBars, Icon

## Scan now + source detection (new)
- Launch shows an animated logo, then the dashboard.
- **Scan now** (Dashboard or Scans page) walks every fixed drive (full) or the common folders (quick).
- Source of each file: `email` (Zone.Identifier says webmail, or file is in an Outlook/Thunderbird cache),
  `usb` (removable drive), `download` (Downloads folder or marked as internet), otherwise `local`.
- **Auto-block**: when a scan finishes, every file scoring >= 0.5 is moved to `<userData>/quarantine`
  automatically (no prompt, no checkbox). Files are moved, never deleted, and a .json note keeps the original path.
  The Scans page has a **Restore** button for false positives; restored files are remembered and not blocked again.
- Downloads guard: new files in Downloads are scored on arrival and blocked the same way (any source).
- The **Scan now** button lives in the hero card at the top of the Dashboard (with live progress) and in the Scans header.
