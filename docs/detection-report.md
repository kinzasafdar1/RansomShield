# Detection report (US-19)

A security analyst can open any alert and review the detection in detail. The report is the alert detail page in the RansomShield desktop app.

## How to open it
1. Open the app and click **Alerts**.
2. Click any alert in the table.

## What the report shows

| Section | What it shows |
|---------|---------------|
| Header | File name, source (USB drive or download), date and time, ransomware family and confidence, status |
| Summary | One sentence: blocked or allowed, the score, and the biggest factor |
| Score ring | Overall score, plus the static, dynamic and decoy parts |
| File details | File name, type, size, location and SHA-256 hash with a copy button |
| Why it was flagged | Bars showing how much each reason raised or lowered the score |
| Timeline | What happened and when, in order |
| Automated response | Quarantine, process kill, network block and rollback progress |
| Recommended actions | Next steps for the analyst |
| Triage | Mark the alert as reviewed or as a false positive |
| Export | Print or save as PDF, or export the alert as JSON |

## Print and PDF
Click **Print / Save as PDF**. The print layout hides the sidebar and buttons and shows the report in one column. Choose **Save as PDF** as the printer.

A sample is in [detection-report-sample.pdf](detection-report-sample.pdf).

## Data fields
The report reads the alert fields described in [alert-format.md](alert-format.md). The report fields are optional. When an alert does not have them, the page shows `-` or a short message instead of failing.

| Field | Used for |
|-------|----------|
| `sha256` | SHA-256 in File details |
| `fileSize` | File size |
| `fileType` | File type |
| `path` | Location |
| `timeline` | Timeline card |
| `recommendations` | Recommended actions card |

The hashes in the demo data are placeholders, not real file hashes.

## Screenshots

Blocked alert:

![Blocked alert report](detection-report-invoice.png)

Allowed alert:

![Allowed alert report](detection-report-allowed.png)

## Testing

Tested by hand in the desktop app with demo data.

| Test | Result |
|------|--------|
| Blocked alert shows all sections | Pass |
| Allowed alert shows "No action needed" | Pass |
| Copy button copies the SHA-256 | Pass |
| Alert with missing report fields does not crash | Pass |
| Restore remaining files updates the rollback count | Pass |
| Triage mark is kept after leaving the page | Pass |
| Print / Save as PDF gives a clean one-column report | Pass |
| Export JSON downloads the alert | Pass |
| `npm run build` succeeds | Pass |

## Known limits
- The app uses demo data. Real alerts will come from the detection backend in a later story.
- The timeline and recommendations in the demo data are written by hand. The backend will need to supply them.