"""Vælger det bedste forsøg pr. linje og skriver de færdige klip.
  python vaelg.py mangler 3-5 > fil.json   # linjer uden et godt forsøg -> flere forsøg til lav.py job
  python vaelg.py skriv                     # public/stemme/*.mp3, ARB/valg.json
"""
import json, sys
from tekst import ARB, RAA, ROD, linjer
import maal
T = linjer(); UD = ROD / "public/stemme"
FORBUD = {k: set(v) for k, v in json.loads((ARB / "forbud.json").read_text()).items()} if (ARB / "forbud.json").exists() else {}

OK = set(json.loads((ARB / "ok.json").read_text())) if (ARB / "ok.json").exists() else set()

def point(k, m):
    """Lavest er bedst: rigtige ord først, derefter tydelighed, tempo, klang."""
    if "a" not in m: return 99
    if "mos" not in m: m["mos"] = (3.4, 3)
    n = len(T[k].split()); p = m["we"] + 1.5 * min(m["tab"], 2) + .4 * (1 - m["svag"]) + .5 * max(0, 3.5 - m["mos"][0]) + .25 * max(0, 3.2 - m["mos"][1])
    if n > 2: p += .5 * max(0, m["wps"] - 3.1) + .5 * max(0, 1.9 - m["wps"])
    return round(p + 2 * m["kap"] + .03 * max(0, m["loes"] + 24) + 1.5 * max(0, m["pause"] - (.9 if any(c in T[k][:-1] for c in ",.?!") else .4)), 3)

def bedst():
    M, B = maal.hent(), {}
    for n, m in M.items():
        k, t = n.split("__")
        if k in T and t not in FORBUD.get(k, ()): B.setdefault(k, []).append((min(.9, point(k, m)) if n in OK else point(k, m), n, m))
    return {k: sorted(v, key=lambda t: t[:2]) for k, v in B.items()}

def god(k, v):
    """Hvert ord hørt rigtigt, intet klippet af, ingen underlige huller. OK: forsøg, der er vurderet enkeltvis, fordi genkenderen blot staver et ord anderledes."""
    p, n, m = v; return "a" in m and not m["kap"] and m["pause"] < 1.3 and (m["we"] == 0 and p < 1.7 or n in OK)

if __name__ == "__main__":
    B = bedst()
    if sys.argv[1] == "mangler":
        a, b = map(int, sys.argv[2].split("-")); pre = tuple(sys.argv[3].split(",")) if len(sys.argv) > 3 else ("",); d = [k for k in T if k.startswith(pre) and not (k in B and god(k, B[k][0]))]
        print(json.dumps({f"{k}__{t}": T[k] for k in d for t in range(a, b + 1)}, ensure_ascii=False))
        for k in d: print(k, T[k], "->", *[f"{n.split('__')[1]}:{m['h']} ({p})" for p, n, m in B.get(k, [])[:3]], file=sys.stderr)
        print(len(d), "linjer", file=sys.stderr)
    else:  # kun hele sider, så der aldrig er to stemmer på samme side
        import soundfile as sf, lyd
        VF, JF = ARB / "valg.json", ROD / "data/stemme.json"; V = json.loads(VF.read_text()) if VF.exists() else {}
        side = lambda k: k.rsplit("-", 1)[0] if k[0] != "t" else k
        klar = {k for k in T if k in B and god(k, B[k][0])}; hele = {side(k) for k in T} - {side(k) for k in T if k not in klar}; med = [k for k in T if side(k) in hele]
        for k in med:
            p, n, m = B[k][0]; f = UD / f"{k}.mp3"
            if V.get(k, {}).get("fil") != n or not f.exists():
                x, sr = sf.read(RAA / f"{n}.wav", dtype="float32"); V[k] = dict(fil=n, point=p, sek=lyd.faerdig(x, sr, m["a"], m["b"], f), **m)
        for f in UD.glob("*-*.mp3"):
            if f.stem not in med: f.unlink()
        VF.write_text(json.dumps(V, ensure_ascii=False, indent=0)); J = json.loads(JF.read_text()) if JF.exists() else {"linjer": {}, "ord": {}}
        J["linjer"] = {k: V[k]["sek"] for k in med}; JF.write_text(json.dumps(J, ensure_ascii=False, separators=(",", ":"))); print(len(klar), "godkendt,", len(med), "skrevet af", len(T))
