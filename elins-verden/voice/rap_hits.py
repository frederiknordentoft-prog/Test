#!/usr/bin/env python3
"""Måler, hvornår hvert ord slår an i raplinjerne, så rimordet kan lægges præcist på slaget.

  TTS_SRC=<mappen> /opt/tv2-asr/bin/python voice/rap_hits.py     # efter pick_voice.py
Skriver src/play/rap-hits.json: {replik: [varighed, [sekunder for hvert ords vokal]]}, regnet fra første
hørbare lyd, fordi browserne lægger forskellig tavshed foran en mp3.
"""
import json, os, subprocess, sys
from pathlib import Path
sys.path[:0] = [os.environ["TTS_SRC"], str(Path(__file__).parent)]
os.environ.setdefault("HF_HUB_OFFLINE", "1")
import numpy as np, torch, torchaudio.functional as AF
import lines as L
from asr_check import emissions, load_asr

root = Path(__file__).resolve().parents[1]
index_f, bin_f, out_f = (Path(p) for p in (sys.argv[1:4] or [root / "src/voice-index.json", root / "public/voice.bin", root / "src/play/rap-hits.json"]))
index, blob, SR = json.loads(index_f.read_text()), bin_f.read_bytes(), 24000

def envelope(x):  # som envelope() i beats.ts
    m = len(x) // 240
    return np.sqrt((x[: m * 240].reshape(m, 240) ** 2).mean(1))

out = {}
for key, (_, text) in L.load().items():
    if key not in index or not (key.startswith("rap.") and "-" in key or key in ("rap.hook", "rap.hook2", "rap.taelned")): continue
    o, n = index[key]
    x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-f", "mp3", "-i", "-", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], input=blob[o:o + n], capture_output=True, check=True).stdout, np.float32)
    e = envelope(x); first = int(np.argmax(e > e.max() * 0.07)) * 0.01
    em, pad = emissions(AF.resample(torch.from_numpy(x.copy()), SR, 16000).numpy()); tok = load_asr()[2]
    words = ["".join(c for c in w if c.isalpha()) for w in text.lower().split()]; full = "|".join(words)
    ali, sc = AF.forced_align(em[None], torch.tensor([[tok.convert_tokens_to_ids(c) for c in full]], dtype=torch.int32), blank=tok.pad_token_id)
    sp, i, hits = AF.merge_tokens(ali[0], sc[0].exp(), blank=tok.pad_token_id), 0, []
    db = np.log(np.maximum(e, e.max() * 0.03))
    for w in words:
        v = next((j for j, c in enumerate(w) if c in "aeiouyæøå"), 0); t = sp[i + v].start * 0.02 - pad / 16000
        # Modellen svarer lidt efter lyden: ret ind til den største stigning lige omkring
        c = round(t * 100); near = range(max(4, c - 7), min(len(e) - 4, c + 4))
        if near: t = max(near, key=lambda j: db[j:j + 4].mean() - db[j - 4:j].mean() - ((j - c + 2) / 9) ** 2) * 0.01
        hits.append(round(t - first, 2)); i += len(w) + 1
    out[key] = [round(len(x) / SR, 2), hits]
    print(key, out[key], "sikkerhed", round(float(np.mean([s.score for s in sp])), 2))
out_f.write_text(json.dumps(out)); print(len(out), "linjer målt")
