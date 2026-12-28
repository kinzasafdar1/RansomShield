# Alert data format (US-18, RAN-78)

This is the contract between the backend (FastAPI + model) and the dashboard.
It matches `src/mockData.js` in the frontend.

| Field | Type | Meaning |
|---|---|---|
| id | number | Unique alert id |
| file | string | File name |
| source | `usb`, `email`, `download` or `local` | Where the file came from |
| date, time | string | When the alert was raised (`01 Dec 2026`, `10:42`) |
| score | 0 to 1 | Unified confidence that the file is ransomware. 0.5 or higher is blocked |
| pStatic | 0 to 1 | Score from static analysis of the file |
| pDynamic | 0 to 1 or null | Score from behaviour analysis, null if not run |
| decoyHit | true/false | A decoy file was touched |
| family | string or null | Predicted ransomware family |
| familyConf | 0 to 1 or null | Confidence in that family |
| status | `quarantined` or `allowed` | Outcome |
| reasons | list of `{text, value}` | Explanation. `value` is the contribution to the score (SHAP). Positive pushes toward ransomware, negative toward safe |
| response | object | `quarantined`, `processKilled`, `networkBlocked` (true/false), `restored`, `total` (file counts) |

`dashboard/alerts_sample.json` holds sample alerts in this format. They are
placeholders for building the UI, not real detections.