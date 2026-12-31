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
import align, asr_check, klip, post
from da_text import expected_duration

root = Path(__file__).resolve().parents[1]
takes = Path(sys.argv[1])
import lines as L
LINES = L.load(); lines = {k: t for k, (_, t) in LINES.items()}
# Figurernes stemmer: samme indtaling med anden tonehøjde. De lyse beholder klangen (formant=preserved) og taler lidt langsommere,
# ellers forsvinder ordene: feen gik fra 70 til 23 % forkerte bogstaver i talegenkendelsen.
VOICE = {
    "": ("", 1), "rim": ("rubberband=pitch=1.34:formant=preserved,aecho=0.8:0.4:60:0.08", 0.94), "sol": ("rubberband=pitch=1.24:formant=preserved", 0.98), "fe": ("rubberband=pitch=1.42:formant=preserved", 0.96),
    "guli": ("rubberband=pitch=1.38:formant=preserved,volume=0.9", 0.96), "drage": ("rubberband=pitch=0.78:formant=shifted", 1), "robot": ("rubberband=pitch=0.95,tremolo=f=42:d=0.45,aecho=0.8:0.6:14:0.3", 0.94),
}
cache_f = takes / "asr.json"
cache = json.loads(cache_f.read_text()) if cache_f.exists() else {}
report, index, blob = {}, {}, b""

ord_f = takes / "ord.json"; ordc = json.loads(ord_f.read_text()) if ord_f.exists() else {}
def kod(fil, af): return subprocess.run(["ffmpeg", "-v", "error", "-i", str(fil), "-af", af, "-ac", "1", "-b:a", "64k", "-f", "mp3", "-write_xing", "0", "-id3v2_version", "0", "-"], capture_output=True, check=True).stdout
def pcm(mp3): return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", "-", "-ar", "16000", "-ac", "1", "-f", "f32le", "-"], input=mp3, capture_output=True, check=True).stdout, np.float32)
ren = lambda s: re.sub(r"\W", "", s.lower())
def enkeltord(key, text):
    """Enkeltord, tal og bogstaver: klip.py finder de klip, der høres bedst alene. De bedste kodes færdig i to tempi og bedømmes igen,
    som barnet hører dem (et rent "be" kunne blive til "de" i sidste led). Regnes kun om, når der er nye optagelser."""
    fil = takes / "cut" / f"{key}.mp3"; fil.parent.mkdir(exist_ok=True); spor = "2|" + text + "|" + ",".join(f.stem for f in sorted(takes.glob(f"{key}__*.wav")))
    if ordc.get(key, {}).get("spor") != spor or not fil.exists():
        ud = []; tmp = takes / "cut" / "_.wav"
        for p0, y, _, _, _, g in klip.bedste(takes, key, text, L.saetning):
            d = len(y) / post.SR; sf.write(tmp, post.process(y, post.SR, trim_silence=False)[0], post.SR)
            for tempo in (0.86 if d < 0.35 else 0.93, 1):
                mp3 = kod(tmp, f"atempo={tempo},adelay=20"); h, a, p = klip.lyt(pcm(mp3), text, klip.bogstav(key))
                ud.append((a + 0.6 * (1 - p) + 0.3 * p0 + (0.1 if tempo == 1 else 0) + max(0, 0.34 - d / tempo) * 3 - (0.6 if a == 0 and ren(h) in (ren(text), klip.bogstav(key)) else 0), mp3, dict(spor=spor, asr=h, cer=a, forlyd=p, take=g, tempo=tempo, dur=round(d, 2))))
        if not ud: return None
        r = min(ud, key=lambda t: t[0]); fil.write_bytes(r[1]); ordc[key] = r[2]
    return fil.read_bytes(), ordc[key]
for key, text in lines.items():
    if key[:2] in L.CARRIER:
        r = enkeltord(key, text)
        if not r: print("MANGLER", key); continue
        report[key] = dict(text=text, asr=r[1]["asr"], cer=r[1]["cer"], forlyd=r[1]["forlyd"], dur=r[1]["dur"], ratio=1, take=r[1]["take"])
        mp3 = r[0]; index[key] = [len(blob), len(mp3)]; blob += mp3; continue
    cands = []
    for f in sorted(takes.glob(f"{key}__[0-9]*.wav")):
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
    mp3 = kod(f, ",".join(filter(None, [f"atempo={(0.9 if ratio < 0.8 else 0.97) * VOICE[LINES[key][0]][1]:.3f}", VOICE[LINES[key][0]][0], "adelay=15"])))
    index[key] = [len(blob), len(mp3)]; blob += mp3
ord_f.write_text(json.dumps(ordc, ensure_ascii=False)); cache_f.write_text(json.dumps(cache, ensure_ascii=False))
(root / "public/voice.bin").write_bytes(blob)
(root / "src/voice-index.json").write_text(json.dumps(index))
(root / "voice/report.json").write_text(json.dumps(report, ensure_ascii=False, indent=1))
bad = {k: v for k, v in report.items() if v["cer"] > 0.05 or not 0.4 < v["ratio"] < 2.4}
print(len(index), "linjer,", len(blob) // 1024, "KB,", sum(v["dur"] for v in report.values()), "s; over tærskel:", len(bad))
for k, v in sorted(bad.items(), key=lambda t: -t[1]["cer"]): print(f'{v["cer"]:.2f} x{v["ratio"]} {k}: "{v["text"]}" -> "{v["asr"]}"')
