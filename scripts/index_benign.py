import csv, hashlib, os

SRC = "data/raw/benign"
CSV_PATH = "datasets/benign_part.csv"
FIELDS = ["sha256", "label", "source", "file_type", "file_size", "family"]

rows, seen = [], set()
for name in sorted(os.listdir(SRC)):
    path = os.path.join(SRC, name)
    ext = name.rsplit(".", 1)[-1].lower()
    if not os.path.isfile(path) or ext not in ("exe", "dll"):
        continue
    with open(path, "rb") as f:
        data = f.read()
    if not data.startswith(b"MZ"):        # every Windows PE file starts with MZ
        continue
    h = hashlib.sha256(data).hexdigest()
    if h in seen:                          # duplicate file, remove it
        os.remove(path)
        continue
    seen.add(h)
    new_path = os.path.join(SRC, f"{h}.{ext}")
    if path != new_path:
        os.rename(path, new_path)          # rename to its hash, like the ransomware files
    rows.append([h, "benign", "Windows host", ext, len(data), "benign"])

with open(CSV_PATH, "w", newline="") as f:
    w = csv.writer(f)
    w.writerow(FIELDS)
    w.writerows(rows)
print(f"Indexed {len(rows)} benign files into {CSV_PATH}")