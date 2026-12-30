"""Samler replikkerne. "@drage Mums!" betyder: sig "Mums!" med dragens stemme."""
import json
from pathlib import Path
ORDER = ["kerne", "steder", "ord", "tal20", "figurer", "rap", "rim", "lyd", "helt", "venner", "tal", "killing", "perler", "vej", "skriv", "bogstaver", "leg", "papir", "pony", "dryp"]
CARRIER = {"w.": "Ordet er", "n.": "Tallet er", "b.": "Bogstavet er"}

def load():
    d, out = Path(__file__).parent / "lines", {}
    for f in ORDER + sorted(p.stem for p in d.glob("*.json") if p.stem not in ORDER):
        for k, v in json.loads((d / f"{f}.json").read_text()).items():
            who, _, t = v[1:].partition(" ") if v.startswith("@") else ("", "", v)
            assert k not in out, k
            out[k] = (who, t)
    return out
