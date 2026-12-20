# Training Data Balance Report (US-02, RAN-34)

## Final dataset
| Split | Ransomware | Benign | Total |
|---|---|---|---|
| train | 273 | 273 | 546 |
| val | 59 | 59 | 118 |
| test | 58 | 58 | 116 |
| **all** | **390** | **390** | **780** |

Each split is 50% ransomware and 50% benign, and holds exe and dll files of both classes.

## Method
1. **Audit** (`scripts/audit_balance.py`, `docs/balance_audit.png`). The merged manifest held 390 ransomware (8 families) and 810 benign samples. That is a 1:2 class imbalance.
2. **Hidden imbalance found.** 96% of ransomware were `.exe` (373 exe, 17 dll), but 42% of benign files were `.dll` (467 exe, 343 dll). A model could learn "dll means safe" instead of learning ransomware behaviour.
3. **Balancing** (`scripts/make_balanced.py`). All 390 ransomware samples were kept. Benign samples were drawn at random (seed 42) to match the ransomware exe/dll counts exactly: 373 exe + 17 dll in each class.
4. **Split** (`scripts/make_split.py`). A stratified 70/15/15 split by class and file type, seed 42.
5. **Verification** (`scripts/verify_split.py`). Each hash is in exactly one split, labels agree with the manifest, and class and file-type counts match.

## How to use the splits
- Train on `train` only. Tune settings on `val`.
- Use `test` once, at the very end, for the reported results.

## Metrics to report
Accuracy alone is not enough. Report:
- **Recall** (ransomware detected / all ransomware). This is the most important one, because a miss is the costly error.
- **False-positive rate** (safe files wrongly flagged / all safe files).
- **Precision** and **F1**.
- The **confusion matrix**.

## Limitations
- **Few DLLs.** There are only 17 DLLs per class, and the test set holds 2 per class. Results by file type for DLLs are too noisy to trust.
- **Balanced test set.** Real systems see far more safe files than ransomware. Precision on a 50/50 test set overstates real-world precision, so the false-positive rate matters more.
- **Small dataset.** 780 samples can overfit. Treat results as a prototype, not a final claim.
- **Different sources.** Ransomware came from MalwareBazaar and benign files from clean Windows installs. A model could learn source artefacts rather than behaviour.

## Reproduce
```
python scripts/build_manifest.py
python scripts/make_balanced.py
python scripts/make_split.py
python scripts/verify_split.py
```