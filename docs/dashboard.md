# Alert Dashboard (US-18, RAN-50)

A desktop dashboard (Electron + React) that lists every alert with its score and an explanation, so an analyst can triage quickly.

![Alerts list](dashboard-alerts.png)

![Alert detail](dashboard-detail.png)

## What it shows
- **Alert list:** date, time, file, source, family, score and status. Sort by newest or by highest score.
- **Summary cards:** total alerts, high, medium, low, and alerts that still need review.
- **Filters:** blocked or allowed, severity (high 0.90 and above, medium 0.50 to 0.89, low below 0.50), unreviewed only, and search by file name.
- **Alert detail:** score ring, a one-line summary, the reasons behind the score (red bars raise it, the other bars lower it) and the automated response.
- **Triage:** mark an alert as reviewed or as a false positive. Marks are kept in the app's local storage on this computer.

## Run it
```
cd frontend
npm install
npm run dev
```
The app uses sample alerts from `frontend/src/mockData.js`. They have the same format as `dashboard/alerts_sample.json`, described in `docs/alert-format.md`.

## How it was tested
Checked by hand on the sample alerts:

| Check | Expected | Result |
|---|---|---|
| Sort by highest score | 0.96, 0.91, 0.88, 0.04 | Pass |
| Severity filter High | Only alerts at 0.90 and above | Pass |
| Detail page summary | Shows score and biggest factor | Pass |
| Mark reviewed | Shows in the list and drops from "Needs review" | Pass |
| Unreviewed only | Hides reviewed alerts | Pass |
| `npm run build` | Compiles without errors | Pass |

## Limitations
- Sample data only. Real scores and explanations come from the model backend in a later story.
- Triage marks are stored on this computer only and are not shared.
- The app's demo "Scan now" and Downloads guard are outside this story. They use a simple file-name heuristic and move files, so they should not be run on a real machine.