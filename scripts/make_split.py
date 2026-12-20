import csv, random
from collections import defaultdict, Counter

random.seed(42)
rows = list(csv.DictReader(open("datasets/balanced.csv", newline="")))

# group by label + file type so every split keeps both
groups = defaultdict(list)
for r in rows:
    groups[(r["label"], r["file_type"])].append(r)

for g in groups.values():
    random.shuffle(g)
    n = len(g)
    n_train, n_val = round(n * 0.70), round(n * 0.15)
    for i, r in enumerate(g):
        r["split"] = "train" if i < n_train else "val" if i < n_train + n_val else "test"

out = [r for g in groups.values() for r in g]
fields = list(rows[0].keys()) + ["split"]
with open("datasets/split.csv", "w", newline="") as f:
    w = csv.DictWriter(f, fieldnames=fields)
    w.writeheader()
    w.writerows(out)

print("Rows per split and label:")
for k, v in sorted(Counter((r["split"], r["label"]) for r in out).items()):
    print(f"  {k[0]:<6}{k[1]:<11}{v}")
print("Rows per split and type:")
for k, v in sorted(Counter((r["split"], r["file_type"]) for r in out).items()):
    print(f"  {k[0]:<6}{k[1]:<5}{v}")
hashes = [r["sha256"] for r in out]
print("Each hash in exactly one split:", len(hashes) == len(set(hashes)))
print("Total:", len(out))