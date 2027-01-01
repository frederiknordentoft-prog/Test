"""Samler replikkerne. "@drage Mums!" betyder: sig "Mums!" med dragens stemme."""
import json
from pathlib import Path
ORDER = ["kerne", "steder", "ord", "tal20", "figurer", "rap", "rim", "lyd", "helt", "venner", "tal", "killing", "perler", "vej", "pusle", "skriv", "bogstaver", "leg", "papir", "pony", "dryp"]
# Enkeltord indtales i to slags hele sætninger. klip.py klipper ordet ud, og pick_voice.py vælger det klip, der høres bedst alene.
CARRIER = {"w.": "Ordet er", "n.": "Tallet er", "b.": "Bogstavet er"}
KOLON = {"w.": "Her er ordet:", "n.": "Her er tallet:", "b.": "Her er bogstavet:"}

# De sværeste ord bliver tydeligst i en naturlig sætning (slags 'k')
SAERLIG = {"w.is": "Hun spiser en dejlig", "w.bro": "De går over en gammel", "b.u": "Det her bogstav hedder", "b.g": "Det her bogstav hedder", "w.ugle": "I træet sidder en gammel", "w.and": "I søen svømmer en lille", "w.raev": "I skoven bor en rød"}

def saetning(key, t, slags):
    """Sætningen omkring et enkeltord. slags: 'c', 'h' eller 'k' (første tegn i optagelsens nummer)."""
    if slags == "k": return f"{SAERLIG[key]} {t[0].lower() + t[1:] if key[0] != 'b' else t}"
    return f"{(KOLON if slags == 'h' else CARRIER)[key[:2]]} {t[0].lower() + t[1:] if key[0] != 'b' else t}"

def load():
    d, out = Path(__file__).parent / "lines", {}
    for f in ORDER + sorted(p.stem for p in d.glob("*.json") if p.stem not in ORDER):
        for k, v in json.loads((d / f"{f}.json").read_text()).items():
            who, _, t = v[1:].partition(" ") if v.startswith("@") else ("", "", v)
            assert k not in out, k
            out[k] = (who, t)
    return out
