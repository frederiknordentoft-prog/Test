"""Anden mening: CoRal Røst-v3 Whisper (1.5b). Den første genkender staver enkelte ord efter lyden ("togen" for "tågen").
Hører Whisper netop linjen, og passer teksten også med den første, godkendes forsøget (ARB/ok.json). python dommer.py [forsøg pr. linje]"""
import json, os, sys
import soundfile as sf, torch, torchaudio.functional as AF
import lyt, vaelg
from huggingface_hub import snapshot_download
from tekst import ARB, RAA
from transformers import WhisperForConditionalGeneration, WhisperProcessor
d = snapshot_download("CoRal-project/roest-v3-whisper-1.5b", revision="7182cced29631ef7d7776eb8c01f24624b9b9b04", allow_patterns=["*.json", "merges.txt", "model-*.safetensors", "README.md"], local_files_only=True)
pr, mo = WhisperProcessor.from_pretrained(d), WhisperForConditionalGeneration.from_pretrained(d, dtype=torch.bfloat16).eval()
OF, WF = ARB / "ok.json", ARB / "whisper.json"; ok = json.loads(OF.read_text()) if OF.exists() else []; W = json.loads(WF.read_text()) if WF.exists() else {}
N = int(sys.argv[1]) if len(sys.argv) > 1 else 2
for k, v in vaelg.bedst().items():
    if vaelg.god(k, v[0]): continue
    for p, n, m in sorted((c for c in v if "a" in c[2] and not c[2]["kap"] and c[2]["tab"] < .32), key=lambda c: c[2]["tab"])[:N]:
        if n not in W:
            x, sr = sf.read(RAA / f"{n}.wav", dtype="float32"); y = AF.resample(torch.from_numpy(x[max(0, int((m["a"] - .2) * sr)):int((m["b"] + .2) * sr)]), sr, 16000).numpy()
            with torch.inference_mode(): W[n] = pr.batch_decode(mo.generate(pr(y, sampling_rate=16000, return_tensors="pt").input_features.to(torch.bfloat16), language="da", task="transcribe", max_new_tokens=60), skip_special_tokens=True)[0].strip()
        g = lyt.ens(lyt.norm(W[n])) == lyt.ens(lyt.norm(vaelg.T[k])); print("OK " if g else "nej", n, vaelg.T[k], "|", m["h"], "|", W[n], flush=True)
        if g: ok.append(n); break
    OF.write_text(json.dumps(sorted(set(ok)))); WF.write_text(json.dumps(W, ensure_ascii=False, indent=0))
