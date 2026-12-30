#!/usr/bin/env python3
"""Genererer Agnes Verdens tale (Røst-v3, stemme Nic).

Bruger værktøjerne fra talvennerne2/scripts/tts (branch claude/math-app-children-ios-4jihdr):
  bash setup.sh                                  # én gang: venvs + modeller
  TTS_SRC=<mappen> /opt/tv2-tts/bin/python voice/gen_voice.py <takes-mappe> [antal takes]
Derefter voice/pick_voice.py i /opt/tv2-asr. Genoptagelig: eksisterende takes springes over.
"""
import json, os, sys
from pathlib import Path
sys.path[:0] = [os.environ["TTS_SRC"], str(Path(__file__).parent)]
os.environ.setdefault("HF_HUB_OFFLINE", "1")
import soundfile as sf
import post, probe

out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
takes = int(sys.argv[2]) if len(sys.argv) > 2 else 1
only = set(filter(None, sys.argv[3].split(","))) if len(sys.argv) > 3 else None
import lines as L
lines = {k: t for k, (_, t) in L.load().items()}
# CARRIER=1: enkeltord, tal og bogstaver indtales i en hel sætning. pick_voice.py klipper ordet ud; det bliver langt tydeligere.
carrier = bool(os.environ.get("CARRIER"))
if carrier:
    lines = {k: f"{L.CARRIER[k[:2]]} {t[0].lower() + t[1:] if k[0] != 'b' else t}" for k, t in lines.items() if k[:2] in L.CARRIER}
# PART=0/2 deler arbejdet mellem to processer
part, parts = map(int, os.environ.get("PART", "0/1").split("/"))
lines = dict([kv for i, kv in enumerate(lines.items()) if i % parts == part])
eng = probe.Engine(int(os.environ.get("THREADS", "4")))
eng.use_voice("nic")
for take in ([int(os.environ["TAKE"])] if "TAKE" in os.environ else range(takes)):
    for key, text in lines.items():
        if only and key not in only: continue
        f = out / f"{key}__{'c' if carrier else ''}{take}.wav"
        if f.exists(): continue
        try:
            x, tm = eng.generate(text, probe.seed_for("agnes." + key + text, take))
            y, st = post.process(x, probe.SR)
            sf.write(f, y, post.SR)
            print(take, key, round(st.dur, 2), "s på", tm["t_total"], flush=True)
        except Exception as e:  # én dårlig linje må ikke stoppe kørslen
            print("FEJL", key, repr(e), flush=True)
