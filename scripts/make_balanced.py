import csv, random
from collections import Counter

random.seed(42)  # reproducible selection

rows = list(csv.DictReader(open("datasets/manifest.csv", newline="")))
ransom = [r for r in rows if r["label"] == "ransomware"]
benign = [r for r in rows if r["label"] == "benign"]

need = Counter(r["file_type"] for r in ransom)   # exe/dll counts to match
chosen = []
for ftype, n in need.items():
    pool = [r for r in benign if r["file_type"] == ftype]
    if len(pool) < n:
        raise SystemExit(f"Not enough benign {ftype}: have {len(pool)}, need {n}")
    chosen += random.sample(pool, n)

out = ransom + chosen
fields = list(rows[0].keys())
with open("datasets/balanced.csv", "w", newline="") as f:
    w = csv.DictWriter(f, fieldnames=fields)
    w.writeheader()
    w.writerows(out)

print("Rows per label:", dict(Counter(r["label"] for r in out)))
print("Rows per label and type:")
for k, v in sorted(Counter((r["label"], r["file_type"]) for r in out).items()):
    print(f"  {k[0]:<11}{k[1]:<5}{v}")
print("Unique hashes:", len({r["sha256"] for r in out}) == len(out))
print("Total:", len(out))