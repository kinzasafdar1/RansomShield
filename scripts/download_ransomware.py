import argparse, csv, os, time
import requests

URL = "https://mb-api.abuse.ch/api/v1/"
HEAD = {"Auth-Key": os.environ["MB_AUTH_KEY"]}
OUT_DIR = "data/raw/ransomware"
CSV_PATH = "datasets/ransomware_part.csv"
FIELDS = ["sha256", "label", "source", "file_type", "file_size", "family"]

def list_samples(family, limit):
    r = requests.post(URL, headers=HEAD, timeout=60,
                      data={"query": "get_siginfo", "signature": family, "limit": limit})
    data = r.json()
    if data.get("query_status") != "ok":
        print("Query status:", data.get("query_status"))
        return []
    return data["data"]

def download(sha256):
    path = os.path.join(OUT_DIR, sha256 + ".zip")
    if os.path.exists(path):
        return "exists"
    r = requests.post(URL, headers=HEAD, timeout=120,
                      data={"query": "get_file", "sha256_hash": sha256})
    if not r.content.startswith(b"PK"):   # a real zip starts with PK
        return "failed"
    with open(path, "wb") as f:
        f.write(r.content)                # stays zipped, never opened
    return "saved"

def known_hashes():
    if not os.path.exists(CSV_PATH):
        return set()
    with open(CSV_PATH, newline="") as f:
        return {row["sha256"] for row in csv.DictReader(f)}

def main():
    p = argparse.ArgumentParser()
    p.add_argument("family")
    p.add_argument("--limit", type=int, default=5)
    args = p.parse_args()

    os.makedirs(OUT_DIR, exist_ok=True)
    seen = known_hashes()
    new_file = not os.path.exists(CSV_PATH)
    added = 0
    with open(CSV_PATH, "a", newline="") as f:
        w = csv.writer(f)
        if new_file:
            w.writerow(FIELDS)
        for s in list_samples(args.family, args.limit):
            if s.get("file_type") not in ("exe", "dll"):
                continue
            h = s["sha256_hash"]
            if h in seen:
                continue
            result = download(h)
            print(h[:16], result)
            if result in ("saved", "exists"):
                w.writerow([h, "ransomware", "MalwareBazaar", s["file_type"],
                            s["file_size"], s.get("signature") or args.family])
                seen.add(h)
                added += 1
            time.sleep(1)
    print(f"Added {added} {args.family} samples to {CSV_PATH}")

if __name__ == "__main__":
    main()