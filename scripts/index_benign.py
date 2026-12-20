import csv, hashlib, os

SRC = "data/raw/benign"
CSV_PATH = "datasets/benign_part.csv"
FIELDS = ["sha256", "label", "source", "file_type", "file_size", "family"]

rows, dups, nonpe = [], 0, 0
for name in sorted(os.listdir(SRC)):
    path = os.path.join(SRC, name)
    ext = name.rsplit(".", 1)[-1].lower()
    if not os.path.isfile(path) or ext not in ("exe", "dll"):
        continue
    with open(path, "rb") as f:
        data = f.read()
    if not data.startswith(b"MZ"):        # not a real PE file
        os.remove(path)
        nonpe += 1
        continue
    h = hashlib.sha256(data).hexdigest()
    target = f"{h}.{ext}"
    if name != target:
        tpath = os.path.join(SRC, target)
        if os.path.exists(tpath):          # same file already stored
            os.remove(path)
            dups += 1
            continue
        os.rename(path, tpath)
    rows.append([h, "benign", "Windows host", ext, len(data), "benign"])

with open(CSV_PATH, "w", newline="") as f:
    w = csv.writer(f)
    w.writerow(FIELDS)
    w.writerows(rows)
print(f"Indexed {len(rows)} benign files | duplicates removed: {dups} | non-PE removed: {nonpe}")