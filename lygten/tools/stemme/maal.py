"""Måler alle råforsøg (genoptagelig): python maal.py [præfiks]  -> ARB/maal.json"""
import json, sys, time
import soundfile as sf
import lyt
from tekst import ARB, RAA, linjer
F = ARB / "maal.json"
def hent(): return json.loads(F.read_text()) if F.exists() else {}
if __name__ == "__main__":
    M, T = hent(), linjer(); n = 0
    for f in sorted(RAA.glob((sys.argv[1] if len(sys.argv) > 1 else "") + "*.wav")):
        k = f.stem.split("__")[0]
        if f.stem in M or k not in T: continue
        x, sr = sf.read(f, dtype="float32"); r = lyt.lyt(x, sr, T[k]); m = dict(h=r["h"], we=r["we"], ce=r["ce"], tab=r["tab"])
        if r["ord"]:
            a, b, l = lyt.graenser(x, sr, r); o = r["ord"]; m.update(a=round(a, 3), b=round(b, 3), loes=l, kap=b >= len(x) / sr - .02, wps=round(len(o) / (b - a), 2), pause=max([q[1] - p[2] for p, q in zip(o, o[1:])] + [0]), svag=min(q[3] for q in o)); m.update(mos=lyt.mos(x[int(a * sr):int(b * sr)], sr)) if not r["we"] else None
        M[f.stem] = m; n += 1
        if n % 20 == 0: F.write_text(json.dumps(M, ensure_ascii=False))
    F.write_text(json.dumps(M, ensure_ascii=False)); print(n, "nye målt,", len(M), "i alt")
