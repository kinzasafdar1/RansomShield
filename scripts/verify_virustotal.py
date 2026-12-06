import csv, os, time
import requests

KEY = os.environ["VT_API_KEY"]
INPUTS = ["datasets/ransomware_part.csv", "datasets/benign_part.csv"]
OUT = "datasets/vt_results.csv"
FIELDS = ["sha256", "label", "vt_status", "malicious", "suspicious", "harmless", "undetected"]
DAILY_LIMIT = 480      # free key allows 500 per day
DELAY = 16             # free key allows 4 per minute

def load_rows():
    rows = []
    for p in INPUTS:
        with open(p, newline="") as f:
            rows += [(r["sha256"], r["label"]) for r in csv.DictReader(f)]
    return rows

def done_hashes():
    if not os.path.exists(OUT):
        return set()
    with open(OUT, newline="") as f:
        return {r["sha256"] for r in csv.DictReader(f)}

def lookup(h):
    r = requests.get(f"https://www.virustotal.com/api/v3/files/{h}",
                     headers={"x-apikey": KEY}, timeout=60)
    if r.status_code == 404:
        return "not_found", {}
    if r.status_code == 429:
        return "quota", {}
    if r.status_code != 200:
        return "error", {}
    return "found", r.json()["data"]["attributes"]["last_analysis_stats"]

def summary():
    with open(OUT, newline="") as f:
        rows = list(csv.DictReader(f))
    for label in ("ransomware", "benign"):
        sub = [r for r in rows if r["label"] == label]
        found = [r for r in sub if r["vt_status"] == "found"]
        if label == "ransomware":
            ok = [r for r in found if int(r["malicious"]) >= 5]
        else:
            ok = [r for r in found if int(r["malicious"]) == 0]
        print(f"{label}: checked={len(sub)} found={len(found)} verified={len(ok)}")

def main():
    todo = [(h, l) for h, l in load_rows() if h not in done_hashes()]
    print(f"{len(todo)} hashes left to check")
    new = not os.path.exists(OUT)
    with open(OUT, "a", newline="") as f:
        w = csv.writer(f)
        if new:
            w.writerow(FIELDS)
        for i, (h, label) in enumerate(todo[:DAILY_LIMIT], 1):
            status, s = lookup(h)
            if status == "quota":
                print("Quota reached, stopping. Run again later.")
                break
            if status == "error":
                continue
            w.writerow([h, label, status, s.get("malicious", ""), s.get("suspicious", ""),
                        s.get("harmless", ""), s.get("undetected", "")])
            f.flush()
            if i % 20 == 0:
                print(f"{i} checked")
            time.sleep(DELAY)
    summary()

if __name__ == "__main__":
    main()
    