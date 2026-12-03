"""Build the local attraction index from the English Wikivoyage listings CSV."""
import csv
import gzip
import re
import sys
from pathlib import Path

categories = {
    "gallery": r"\b(galler(?:y|ies|ia|ie)|art museum|modern art|fine arts|sculpture park|sculpture garden)\b",
    "museum": r"\b(museum|museo|musée|museu|memorial hall|science cent(?:er|re))\b",
    "park": r"\b(park|gardens?|jardin|jardim|parque|botanical|arboretum)\b",
    "waterfront": r"\b(waterfront|beach|boardwalk|promenade|quayside|seafront|riverwalk)\b",
    "market": r"\b(market|bazaar|mercado|marché|souk)\b",
    "landmark": r"\b(castle|palace|château|old town|historic district|observation deck|viewpoint|lookout|lighthouse|city walls)\b",
}
patterns = [(kind, re.compile(pattern, re.I)) for kind, pattern in categories.items()]
skip = re.compile(r"\b(car park|parking|industrial park|business park|mobile home park|rv park|amusement park|theme park|water park|national park|supermarket|former|defunct|closed)\b", re.I)
def clean(value):
    return " ".join(value.split()).strip()

rows = set()
with open(sys.argv[1], encoding="utf-8-sig", newline="") as source:
    for row in csv.DictReader(source):
        name, article = clean(row["title"]), clean(row["article"])
        if row["type"] not in ("see", "do", "buy") or not name or not article or any(c in name+article for c in "[]{}<>|") or skip.search(name):
            continue
        kind = next((k for k, p in patterns if p.search(name)), None)
        if not kind or (row["type"] == "buy" and kind != "market"):
            continue
        try:
            lat, lon = float(row["latitude"]), float(row["longitude"])
        except ValueError:
            continue
        if not (-85 < lat < 85 and -180 < lon < 180) or (lat == lon == 0):
            continue
        photo = clean(row["image"]).removeprefix("File:")
        if not re.fullmatch(r"[^<>|{}\[\]/]{1,180}\.(?:jpg|jpeg|png|webp)", photo, re.I):
            photo = ""
        alternate = clean(row["alt"])
        name_zh = alternate if re.fullmatch(r"[\u3400-\u9fff（）()·・ ，、\d-]{2,55}", alternate) else ""
        rows.add((kind, name, article, f"{lat:.5f}", f"{lon:.5f}", photo, name_zh))
dest = Path(__file__).resolve().parents[1] / "lib" / "outing-places.tsv.gz"
dest.write_bytes(gzip.compress("".join("\t".join(r)+"\n" for r in sorted(rows)).encode(), mtime=0))
print(len(rows), "attractions")
