#!/usr/bin/env python3
"""Vælger bedste take pr. linje med talegenkendelse og pakker talen til appen.

  TTS_SRC=<mappen> /opt/tv2-asr/bin/python voice/pick_voice.py <takes-mappe>
Skriver src/voice-index.json, public/voice.bin og voice/report.json.
"""
import json, os, subprocess, sys
from pathlib import Path
sys.path[:0] = [os.environ["TTS_SRC"], str(Path(__file__).parent)]
os.environ.setdefault("HF_HUB_OFFLINE", "1")
import soundfile as sf
import asr_check
from da_text import expected_duration

root = Path(__file__).resolve().parents[1]
takes = Path(sys.argv[1])
import lines as L
LINES = L.load(); lines = {k: t for k, (_, t) in LINES.items()}
# Figurernes stemmer: samme indtaling med anden tonehøjde og klang (rubberband flytter også formanterne)
VOICE = {
    "": "", "rim": "rubberband=pitch=1.38:formant=shifted,aecho=0.8:0.5:38|61:0.16|0.1", "sol": "rubberband=pitch=1.26:formant=shifted", "fe": "rubberband=pitch=1.6:formant=shifted",
    "guli": "rubberband=pitch=1.5:formant=shifted,volume=0.9", "drage": "rubberband=pitch=0.78:formant=shifted", "robot": "rubberband=pitch=0.95,tremolo=f=42:d=0.55,aecho=0.8:0.6:14:0.4",
}
cache_f = takes / "asr.json"
cache = json.loads(cache_f.read_text()) if cache_f.exists() else {}
report, index, blob = {}, {}, b""
for key, text in lines.items():
    cands = []
    for f in sorted(takes.glob(f"{key}__*.wav")):
        if f.name not in cache or cache[f.name]["text"] != text:
            r = asr_check.check(text, asr_check.transcribe(asr_check.read_16k(str(f))))
            info = sf.info(str(f))
            cache[f.name] = dict(text=text, asr=r["asr"], cer=r["cer"], dur=info.frames / info.samplerate)
        c = cache[f.name]
        ratio = c["dur"] / expected_duration(text)
        # Hallucineret hale eller afkortet tale straffes
        pen = 0.5 if not 0.4 < ratio < 2.4 else max(0, 0.8 - ratio) * 0.3  # helst rolig tale
        cands.append((c["cer"] + pen, abs(ratio - 1.1), f, c, ratio))
    if not cands: print("MANGLER", key); continue
    score, _, f, c, ratio = min(cands, key=lambda t: t[:2])
    report[key] = dict(text=text, asr=c["asr"], cer=c["cer"], dur=round(c["dur"], 2), ratio=round(ratio, 2), take=f.stem[-1], n=len(cands))
    mp3 = subprocess.run(["ffmpeg", "-v", "error", "-i", str(f), "-af", ",".join(filter(None, [f"atempo={0.9 if ratio < 0.8 else 0.97}", VOICE[LINES[key][0]], "adelay=15"])), "-ac", "1", "-b:a", "64k", "-f", "mp3", "-write_xing", "0", "-id3v2_version", "0", "-"], capture_output=True, check=True).stdout
    index[key] = [len(blob), len(mp3)]; blob += mp3
cache_f.write_text(json.dumps(cache, ensure_ascii=False))
(root / "public/voice.bin").write_bytes(blob)
(root / "src/voice-index.json").write_text(json.dumps(index))
(root / "voice/report.json").write_text(json.dumps(report, ensure_ascii=False, indent=1))
bad = {k: v for k, v in report.items() if v["cer"] > 0.05 or not 0.4 < v["ratio"] < 2.4}
print(len(index), "linjer,", len(blob) // 1024, "KB,", sum(v["dur"] for v in report.values()), "s; over tærskel:", len(bad))
for k, v in sorted(bad.items(), key=lambda t: -t[1]["cer"]): print(f'{v["cer"]:.2f} x{v["ratio"]} {k}: "{v["text"]}" -> "{v["asr"]}"')
