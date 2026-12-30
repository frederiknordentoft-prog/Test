"""Samler replikkerne. "@monster Mums!" betyder: sig "Mums!" med monstrets stemme."""
import json
from pathlib import Path
ORDER = ["kerne"]
# Enkeltord indtales i en hel sætning, så de bliver tydelige; pick_voice.py klipper ordet ud
CARRIER = {"n.": "Tallet er", "kage.p.": "Det er"}
def baerer(key): return next((c for p, c in CARRIER.items() if key.startswith(p)), None)

def load():
    d, out = Path(__file__).parent / "lines", {}
    for f in ORDER + sorted(p.stem for p in d.glob("*.json") if p.stem not in ORDER):
        for k, v in json.loads((d / f"{f}.json").read_text()).items():
            who, _, t = v[1:].partition(" ") if v.startswith("@") else ("", "", v)
            assert k not in out, k
            out[k] = (who, t)
    return out
