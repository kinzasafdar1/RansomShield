import csv
from collections import Counter

rows = list(csv.DictReader(open("datasets/manifest.csv", newline="")))
by_class = Counter(r["label"] for r in rows)
by_family = Counter((r["label"], r["family"]) for r in rows)

total = len(rows)
print(f"Total samples: {total}\n")
print("Per class:")
for label, n in by_class.most_common():
    print(f"  {label:<12}{n:>5}  ({n/total:.1%})")

ratio = max(by_class.values()) / min(by_class.values())
print(f"\nImbalance ratio (larger/smaller): {ratio:.2f}")

print("\nRansomware per family:")
fam = [(f, n) for (l, f), n in by_family.items() if l == "ransomware"]
for f, n in sorted(fam, key=lambda x: -x[1]):
    print(f"  {f:<12}{n:>5}")

print("\nFile types:")
for (l, t), n in sorted(Counter((r["label"], r["file_type"]) for r in rows).items()):
    print(f"  {l:<12}{t:<5}{n:>5}")

try:
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    fig, ax = plt.subplots(1, 2, figsize=(11, 4))
    ax[0].bar(list(by_class), list(by_class.values()), color=["#2a9d8f", "#e76f51"])
    ax[0].set_title("Samples per class")
    names = [f for f, _ in sorted(fam, key=lambda x: -x[1])]
    ax[1].bar(names, [dict(fam)[f] for f in names], color="#e76f51")
    ax[1].set_title("Ransomware per family")
    ax[1].tick_params(axis="x", rotation=45)
    plt.tight_layout()
    plt.savefig("docs/balance_audit.png", dpi=150)
    print("\nChart saved to docs/balance_audit.png")
except ImportError:
    print("\nmatplotlib not installed, chart skipped")
    