"""Enkeltord. Hvert ord indtales alene (n), og som sidste ord i en sætning (c, h, k), som det klippes ud af. Klippet bedømmes ALENE, som barnet hører det.
  python ord.py job n 0-3 [ord,...] > fil.json      # derefter: python lav.py job fil.json
  python ord.py maal                                 # måler nye forsøg -> ARB/ordmaal.json
"""
import json, sys
import numpy as np
from tekst import ARB, RAA, ord_
# Ord med to udtaler, og ord, der driller alene: her afgør sætningen betydningen
SAER = {"rod": "Træet har en lang rod.", "hul": "Kaninen graver et dybt hul.", "dør": "Hun åbner en dør.", "bid": "Hun tager en lille bid.", "fyr": "Ved havet står et højt fyr.", "pels": "Katten har en blød pels.",
        "tot": "Der lå en lille tot.", "slot": "Kongen bor på et slot.", "siv": "Ved søen står høje siv.", "våd": "Hendes sok er våd.", "tom": "Lygten er helt tom.", "kold": "Hun er meget kold.", "sok": "Hun har hul i sin sok.", "bro": "De går over en gammel bro.", "ræv": "I skoven bor en rød ræv.", "mave": "Hun har ondt i sin mave."}
def saetning(o, slags): return {"n": f"{o.capitalize()}.", "c": f"Ordet er {o}.", "h": f"Her er ordet: {o}.", "k": SAER.get(o, f"Nu siger jeg ordet {o}.")}[slags]
F = ARB / "ordmaal.json"
def hent(): return json.loads(F.read_text()) if F.exists() else {}

def snit(x, sr, tekst):
    """Alle rimelige starter på det sidste ord: dale i lydstyrken mellem forrige ord og ordets første vokal. Genkendelsen vælger bagefter."""
    import lyt
    r = lyt.lyt(x, sr, tekst)
    if len(r["ord"]) < 2: return [], None
    (_, a0, a1, _), (_, b0, b1, _) = r["ord"][-2:]; e = lyt.db(x, sr, 12); h = int(.004 * sr); p = np.arange(int(max(0, a1 - .06) * sr), int(min(b0 + .1, b1) * sr), h); v = e[np.minimum(p, len(e) - 1)]
    return sorted({int(p[i]) for i in range(len(p)) if v[i] == v[max(0, i - 5):i + 6].min()}) or [int(b0 * sr)], lyt.graenser(x, sr, r)[1]

def maal():
    import soundfile as sf, lyt
    M, n, W = hent(), 0, {f: o for o, f in sorted(ord_().items(), key=lambda t: "é" in t[0], reverse=True)}
    for fil in sorted(RAA.glob("w.*.wav")):
        if fil.stem in M: continue
        f, g = fil.stem[2:].split("__"); o = W[f]; x, sr = sf.read(fil, dtype="float32"); ud = []
        if g[0] == "n": kand = [(0, None)]
        else: st, b = snit(x, sr, saetning(o, g[0])); kand = [(s / sr, b) for s in st]
        for a, b in kand:
            if b is not None and b - a < .12: continue
            y = x[int(a * sr):int((b + .1) * sr) if b else None].copy()
            if b is not None: k = int(.008 * sr); y[:k] *= np.linspace(0, 1, k)
            r = lyt.lyt(y, sr, o)
            if not r["ord"]: continue
            s0, s1, l = lyt.graenser(y, sr, r)
            if b is not None: s0 = 0 if s0 < .05 else s0
            ud.append(dict(h=r["h"], ce=r["ce"], tab=r["tab"], svag=r["ord"][0][3], a=round(a + s0, 3), b=round(a + s1, 3), loes=l, kap=a + s1 >= len(x) / sr - .01, mos=lyt.mos(y[int(s0 * sr):int(s1 * sr)], sr)))
        ud.sort(key=lambda m: m["tab"] + .5 * (1 - m["svag"])); M[fil.stem] = ud[:3]; n += 1
        if n % 20 == 0: F.write_text(json.dumps(M, ensure_ascii=False))
    F.write_text(json.dumps(M, ensure_ascii=False)); print(n, "nye målt,", len(M), "i alt")

if __name__ == "__main__":
    if sys.argv[1] == "maal": maal()
    else:
        a, b = map(int, sys.argv[3].split("-")); kun = set(sys.argv[4].split(",")) if len(sys.argv) > 4 else None
        print(json.dumps({f"w.{f}__{sys.argv[2]}{t}": saetning(o, sys.argv[2]) for o, f in ord_().items() for t in range(a, b + 1) if "é" not in o and (not kun or o in kun) and (sys.argv[2] != "k" or o in SAER or kun)}, ensure_ascii=False))
