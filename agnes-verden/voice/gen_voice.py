#!/usr/bin/env python3
"""Genererer Agnes Verdens tale (Røst-v3, stemme Nic).

Bruger værktøjerne fra talvennerne2/scripts/tts (branch claude/math-app-children-ios-4jihdr):
  bash setup.sh                                  # én gang: venvs + modeller
  TTS_SRC=<mappen> /opt/tv2-tts/bin/python voice/gen_voice.py <takes-mappe> [antal takes]
Derefter voice/pick_voice.py i /opt/tv2-asr. Genoptagelig: eksisterende takes springes over.
"""
import json, os, sys
from pathlib import Path
sys.path.insert(0, os.environ["TTS_SRC"])
os.environ.setdefault("HF_HUB_OFFLINE", "1")
import soundfile as sf
import post, probe

out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
takes = int(sys.argv[2]) if len(sys.argv) > 2 else 1
only = set(sys.argv[3].split(",")) if len(sys.argv) > 3 else None
lines = json.loads((Path(__file__).parent / "lines.json").read_text())
eng = probe.Engine(int(os.environ.get("THREADS", "4")))
eng.use_voice("nic")
for take in ([int(os.environ["TAKE"])] if "TAKE" in os.environ else range(takes)):
    for key, text in lines.items():
        if only and key not in only: continue
        f = out / f"{key}__{take}.wav"
        if f.exists(): continue
        try:
            x, tm = eng.generate(text, probe.seed_for("agnes." + key + text, take))
            y, st = post.process(x, probe.SR)
            sf.write(f, y, post.SR)
            print(take, key, round(st.dur, 2), "s på", tm["t_total"], flush=True)
        except Exception as e:  # én dårlig linje må ikke stoppe kørslen
            print("FEJL", key, repr(e), flush=True)
