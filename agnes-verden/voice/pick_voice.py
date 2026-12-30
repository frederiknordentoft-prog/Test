#!/usr/bin/env python3
"""Vælger bedste take pr. linje med talegenkendelse og pakker talen til appen.

  TTS_SRC=<mappen> /opt/tv2-asr/bin/python voice/pick_voice.py <takes-mappe>
Skriver src/voice-index.json, public/voice.bin og voice/report.json.
"""
import json, os, re, subprocess, sys
from pathlib import Path
sys.path[:0] = [os.environ["TTS_SRC"], str(Path(__file__).parent)]
os.environ.setdefault("HF_HUB_OFFLINE", "1")
import soundfile as sf
import numpy as np
import align, asr_check, post
from da_text import expected_duration

root = Path(__file__).resolve().parents[1]
takes = Path(sys.argv[1])
import lines as L
LINES = L.load(); lines = {k: t for k, (_, t) in LINES.items()}
# Figurernes stemmer: samme indtaling med anden tonehøjde. De dybe flytter også klangen. De lyse beholder den og taler
# lidt langsommere: ellers forsvinder ordene (målt med talegenkendelsen).
VOICE = {k: (f"rubberband=pitch={p}:formant={f}{x}", t) for k, (p, f, t, x) in dict(
    monster=(0.74, "shifted", 1, ",aecho=0.8:0.4:22:0.12"), trold=(0.77, "shifted", 1, ""), drage=(0.8, "shifted", 1, ""), pirat=(0.86, "shifted", 1, ""), bjoern=(0.76, "shifted", 1, ""), prinsesse=(1.3, "shifted", 0.96, ""),
    enhjoerning=(1.28, "preserved", 0.94, ",aecho=0.8:0.4:60:0.08"), mus=(1.42, "preserved", 0.91, ",volume=0.9"), nisse=(1.3, "preserved", 0.93, ""), robot=(0.95, "shifted", 1, ",tremolo=f=42:d=0.55,aecho=0.8:0.6:14:0.4")).items()}
cache_f = takes / "asr.json"
cache = json.loads(cache_f.read_text()) if cache_f.exists() else {}
report, index, blob = {}, {}, b""

TAL = "nul et to tre fire fem seks syv otte ni ti".split()
def hoer(x):
    """Genkendelsen skriver tal med cifre. Teksterne har dem med bogstaver."""
    return re.sub(r"\b(10|\d)\b", lambda m: TAL[int(m[1])], asr_check.transcribe(x))
def cut(f, key, text):
    """Klipper det sidste ord ud af bæresætningen. Returnerer (fil, hvad ASR hørte af ordet, fejl 0-1)."""
    out = takes / "cut" / f.name; out.parent.mkdir(exist_ok=True)
    x, sr = sf.read(f, dtype="float32"); x16 = asr_check.read_16k(str(f))
    full = f"{L.baerer(key)} {text}"; words = align.align_words(x16, full)
    (_, _, _), (a, b, _) = align.segment(x, sr, words, [len(words) - 1, 1])
    y, st = post.process(x[a:b], sr); sf.write(out, y, post.SR)
    heard = hoer(x16); r = asr_check.check(text, heard.split()[-1] if heard else "")
    return out, r["asr"], r["cer"] * 0.6 + (1 - words[-1][3]) * 0.6, len(y) / post.SR
for key, text in lines.items():
    cands = []
    for f in sorted(takes.glob(f"{key}__[0-9]*.wav")):
        if f.name not in cache or cache[f.name]["text"] != text:
            r = asr_check.check(text, hoer(asr_check.read_16k(str(f))))
            info = sf.info(str(f))
            cache[f.name] = dict(text=text, asr=r["asr"], cer=r["cer"], dur=info.frames / info.samplerate)
        c = cache[f.name]
        ratio = c["dur"] / expected_duration(text)
        # Hallucineret hale eller afkortet tale straffes
        pen = 0.5 if not 0.4 < ratio < 2.4 else max(0, 0.8 - ratio) * 0.3  # helst rolig tale
        cands.append((c["cer"] + pen, abs(ratio - 1.1), f, c, ratio))
    for f in sorted(takes.glob(f"{key}__c*.wav")):
        if f.name not in cache or cache[f.name]["text"] != text:
            try: g, asr, err, dur = cut(f, key, text)
            except Exception as e: print("KLIP", key, repr(e)); continue
            cache[f.name] = dict(text=text, asr=asr, cer=err, dur=dur)
        c = cache[f.name]; cands.append((c["cer"] - 0.25, 0, takes / "cut" / f.name, c, 1.0))  # udklip foretrækkes
    if not cands: print("MANGLER", key); continue
    score, _, f, c, ratio = min(cands, key=lambda t: t[:2])
    report[key] = dict(text=text, asr=c["asr"], cer=c["cer"], dur=round(c["dur"], 2), ratio=round(ratio, 2), take=f.stem[-1], n=len(cands))
    klang, tempo = VOICE.get(LINES[key][0]) or ("rubberband=pitch=1.15:formant=shifted" * bool(LINES[key][0]), 1)
    mp3 = subprocess.run(["ffmpeg", "-v", "error", "-i", str(f), "-af", ",".join(filter(None, [f"atempo={(0.78 if c['dur'] < 0.35 and '__c' in f.name else 0.9 if ratio < 0.8 else 0.97) * tempo:.3f}", klang, "adelay=15"])), "-ac", "1", "-b:a", "48k", "-f", "mp3", "-write_xing", "0", "-id3v2_version", "0", "-"], capture_output=True, check=True).stdout
    index[key] = [len(blob), len(mp3)]; blob += mp3
cache_f.write_text(json.dumps(cache, ensure_ascii=False))
(root / "public/voice.bin").write_bytes(blob)
(root / "src/voice-index.json").write_text(json.dumps(index))
(root / "voice/report.json").write_text(json.dumps(report, ensure_ascii=False, indent=1))
bad = {k: v for k, v in report.items() if v["cer"] > 0.05 or not 0.4 < v["ratio"] < 2.4}
print(len(index), "linjer,", len(blob) // 1024, "KB,", sum(v["dur"] for v in report.values()), "s; over tærskel:", len(bad))
for k, v in sorted(bad.items(), key=lambda t: -t[1]["cer"]): print(f'{v["cer"]:.2f} x{v["ratio"]} {k}: "{v["text"]}" -> "{v["asr"]}"')
