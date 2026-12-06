import csv

RANSOM = "datasets/ransomware_part.csv"
BENIGN = "datasets/benign_part.csv"
VT = "datasets/vt_results.csv"
OUT = "datasets/manifest.csv"
FIELDS = ["sha256", "label", "source", "file_type", "file_size", "family"]

def read(p):
    with open(p, newline="") as f:
        return list(csv.DictReader(f))

vt = {r["sha256"]: r for r in read(VT)}
rows, dropped, seen = [], 0, set()
for r in read(RANSOM) + read(BENIGN):
    h = r["sha256"]
    if h in seen:
        dropped += 1
        continue
    v = vt.get(h)
    if v and v["vt_status"] == "found":
        mal = int(v["malicious"])
        if r["label"] == "ransomware" and mal < 5:
            dropped += 1
            continue
        if r["label"] == "benign" and mal > 0:
            dropped += 1
            continue
    seen.add(h)
    rows.append({k: r[k] for k in FIELDS})

with open(OUT, "w", newline="") as f:
    w = csv.DictWriter(f, fieldnames=FIELDS)
    w.writeheader()
    w.writerows(rows)

counts = {}
for r in rows:
    counts[r["label"]] = counts.get(r["label"], 0) + 1
print("Rows per label:", counts)
print("Total:", len(rows), "| Removed:", dropped)
print("Unique hashes:", len({r["sha256"] for r in rows}) == len(rows))
print("Missing labels:", sum(1 for r in rows if not r["label"]))