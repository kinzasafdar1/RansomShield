import csv
from collections import Counter

split = list(csv.DictReader(open("datasets/split.csv", newline="")))
manifest = {r["sha256"]: r for r in csv.DictReader(open("datasets/manifest.csv", newline=""))}
results = []

def check(name, ok):
    print(("PASS  " if ok else "FAIL  ") + name)
    results.append(ok)

hashes = [r["sha256"] for r in split]
by_label = Counter(r["label"] for r in split)
types_r = Counter(r["file_type"] for r in split if r["label"] == "ransomware")
types_b = Counter(r["file_type"] for r in split if r["label"] == "benign")

check("780 rows in total", len(split) == 780)
check("each hash appears exactly once (no leakage)", len(set(hashes)) == len(hashes))
check("every hash exists in manifest.csv", all(h in manifest for h in hashes))
check("labels agree with manifest.csv", all(manifest[r["sha256"]]["label"] == r["label"] for r in split))
check("classes are equal in size", len(set(by_label.values())) == 1)
check("exe/dll counts match between classes", types_r == types_b)
for s in ("train", "val", "test"):
    combos = {(r["label"], r["file_type"]) for r in split if r["split"] == s}
    check(f"{s} contains both classes and both file types", len(combos) == 4)

print()
print("Split   Rows   Share   Ransomware share")
for s in ("train", "val", "test"):
    rows = [r for r in split if r["split"] == s]
    rans = sum(r["label"] == "ransomware" for r in rows)
    print(f"{s:<7}{len(rows):<7}{len(rows)/len(split):<8.1%}{rans/len(rows):.1%}")

print()
print("ALL CHECKS PASSED" if all(results) else "SOME CHECKS FAILED")