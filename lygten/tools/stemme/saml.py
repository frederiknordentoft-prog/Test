"""Linjer med flere sætninger, som modellen sluger: hver sætning indtales for sig og sættes sammen med en rolig pause.
  python saml.py job 1-7-1,... 0-3 > fil.json ; python lav.py job fil.json ; python saml.py saml
"""
import json, re, sys
from tekst import RAA, linjer
T = linjer(); dele = lambda k: re.findall(r"[^.?!]+[.?!]", T[k])
if sys.argv[1] == "job":
    a, b = map(int, sys.argv[3].split("-")); print(json.dumps({f"{k}.{i}__{t}": d.strip() for k in sys.argv[2].split(",") for i, d in enumerate(dele(k)) for t in range(a, b + 1)}, ensure_ascii=False))
else:
    import numpy as np, soundfile as sf, lyt
    for k in sorted({f.name.split(".")[0] for f in RAA.glob("*.*__*.wav") if f.name[0] in "123456"}):
        ud = []
        for i, d in enumerate(dele(k)):
            kand = []
            for f in RAA.glob(f"{k}.{i}__*.wav"):
                x, sr = sf.read(f, dtype="float32"); r = lyt.lyt(x, sr, d)
                if r["ord"]: a, b, _ = lyt.graenser(x, sr, r); y = x[max(0, int((a - .03) * sr)):int((b + .06) * sr)].copy(); n = int(.02 * sr); y[:n] *= np.linspace(0, 1, n); y[-n:] *= np.linspace(1, 0, n); kand.append((r["we"] + r["tab"] + .4 * (1 - min(o[3] for o in r["ord"])), r["h"], y / lyt.db(y, sr, 400).max().__rpow__(10 ** .05)))
            p, h, y = min(kand, key=lambda t: t[0]); print(k, i, round(p, 2), h); ud += [y, np.zeros(int(.45 * sr), np.float32)]
        ny = len(list(RAA.glob(f"{k}__s*.wav"))); x = np.concatenate([np.zeros(2400), *ud]); sf.write(RAA / f"{k}__s{ny}.wav", x / abs(x).max() * .6, sr)
