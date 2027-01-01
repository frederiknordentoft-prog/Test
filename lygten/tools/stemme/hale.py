"""Linjer, hvor det sidste ord bliver slugt: linjen indtales med en fortsættelse bagefter, og fortsættelsen klippes væk i pausen.
  python hale.py job "Den lyder anderledes." 3-1-4,... 0-5 > fil.json ; python lav.py job fil.json ; python hale.py klip "Den lyder anderledes." """
import json, sys
from tekst import RAA, linjer
T = linjer(); H = sys.argv[2]
if sys.argv[1] == "job":
    a, b = map(int, sys.argv[4].split("-")); print(json.dumps({f"hale-{k}__{t}": f"{T[k]} {H}" for k in sys.argv[3].split(",") for t in range(a, b + 1)}, ensure_ascii=False))
else:
    import numpy as np, soundfile as sf, lyt
    for f in sorted(RAA.glob("hale-*__*.wav")):
        k, t = f.stem[5:].split("__"); x, sr = sf.read(f, dtype="float32"); r = lyt.lyt(x, sr, f"{T[k]} {H}"); n = len(T[k].split())
        if len(r["ord"]) <= n: continue
        a, b = r["ord"][n - 1][2], r["ord"][n][1]; e = lyt.db(x, sr, 60); i = int(a * sr); j = max(i + 1, int(b * sr)); c = i + int(np.argmin(e[i:j])); print(f.stem, r["h"], "| pause", round(b - a, 2), "dal", round(float(e[c] - e.max())))
        if b - a > .15 and e[c] < e.max() - 30: y = x[:c].copy(); m = int(.02 * sr); y[-m:] *= np.linspace(1, 0, m); sf.write(RAA / f"{k}__h{t}.wav", np.concatenate([y, np.zeros(int(.3 * sr), np.float32)]), sr)
