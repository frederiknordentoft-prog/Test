#!/usr/bin/env python3
"""Lytter til de færdige klip i spillet, ét ad gangen og uden bæresætning, præcis som barnet hører dem.

  TTS_SRC=<mappen> /opt/tv2-asr/bin/python voice/hoer.py w.,n.,b.      # linjer, der begynder sådan. ✗ = genkendt som noget andet
Et ✗ er ikke altid en fejl (genkenderen kan ikke mange enkeltbogstaver), men hvert ét skal vurderes.
"""
import json, os, re, subprocess, sys
from pathlib import Path
rod = Path(__file__).parent.parent; sys.path[:0] = [os.environ["TTS_SRC"], str(Path(__file__).parent)]; os.environ.setdefault("HF_HUB_OFFLINE", "1")
import numpy as np
import asr_check
import lines as L

index, lyd, tekst = json.loads((rod / "src/voice-index.json").read_text()), (rod / "public/voice.bin").read_bytes(), L.load()
def pcm(k):
    o, n = index[k][:2]
    x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", "-", "-ar", "16000", "-ac", "1", "-f", "f32le", "-"], input=lyd[o:o + n], capture_output=True).stdout, np.float32)
    return np.concatenate([np.zeros(6400, np.float32), x, np.zeros(6400, np.float32)])
ren = lambda s: re.sub(r"\W", "", s.lower())
alle = galt = 0
for k in sorted(index):
    if not k.startswith(tuple(sys.argv[1].split(","))): continue
    h, t = asr_check.transcribe(pcm(k)), tekst[k][1]; ok = ren(t) == ren(h); alle += 1; galt += not ok
    print("  " if ok else "✗ ", k, t, "->", h, flush=True)
print(f"{alle - galt} af {alle} genkendt")
