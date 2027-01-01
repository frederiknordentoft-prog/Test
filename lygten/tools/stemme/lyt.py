"""Talegenkendelse (CoRal Røst-v3 wav2vec2, uden sprogmodel, så den ikke retter udtalefejl) og lydmål. Kører i /opt/tv2-asr."""
import os, re
os.environ.update(HF_HUB_OFFLINE="1", HF_HUB_DISABLE_PROGRESS_BARS="1", TRANSFORMERS_VERBOSITY="error")
import numpy as np, torch, torchaudio.functional as AF
from huggingface_hub import snapshot_download
from transformers import Wav2Vec2CTCTokenizer, Wav2Vec2FeatureExtractor, Wav2Vec2ForCTC
torch.set_num_threads(int(os.environ.get("TRAADE", "2")))
_d = snapshot_download("CoRal-project/roest-v3-wav2vec2-315m", revision="beb3e790246d6b9dec1df596b0b21d5c42f4d99c", local_files_only=True,
    allow_patterns=["config.json", "preprocessor_config.json", "vocab.json", "tokenizer_config.json", "special_tokens_map.json", "added_tokens.json", "model.safetensors", "README.md"])
TOK, FE, MOD = Wav2Vec2CTCTokenizer.from_pretrained(_d), Wav2Vec2FeatureExtractor.from_pretrained(_d), Wav2Vec2ForCTC.from_pretrained(_d, dtype=torch.float32).eval()
TAL = "nul en to tre fire fem seks syv otte ni ti".split()

def norm(t):
    t = t.lower().replace("é", "e"); t = re.sub(r"\b(10|\d)\b", lambda m: TAL[int(m[1])], t)
    return " ".join(re.sub(r"[^\w\s]", " ", t).split())

def ens(t):
    """Samme lyd, anden stavemåde: uden mellemrum og dobbeltkonsonanter, "siger" siges "sier", "af" og "ad" siges "a"."""
    t = re.sub(r"\b(1t|2o|3e)\b", lambda m: {"1t": "et", "2o": "to", "3e": "tre"}[m[1]], t); t = re.sub(r"\b(af|ad)\b", "a", re.sub(r"\begn\b", "egen", t))
    t = re.sub(r"\b(sigr|sir|seer|sigre)\b", "siger", t); return re.sub(r"([bdfgklmnprst])\1", r"\1", re.sub(r"[cs]ig?er", "sier", t.replace(" ", "")))

def lev(a, b):
    p = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        c = [i]
        for j, y in enumerate(b, 1): c.append(min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (x != y)))
        p = c
    return p[-1]

PAD = 0.3
def lyt(x, sr, tekst):
    """dict(h=det hørte, we=ordfejl, ce=bogstavfejl, tab=hvor meget ringere teksten passer end det hørte (0 = netop teksten), ord=[(ord, start, slut, sikkerhed)])"""
    x16 = AF.resample(torch.from_numpy(np.asarray(x, np.float32)), sr, 16000).numpy(); z = np.zeros(int(16000 * PAD), np.float32)
    with torch.inference_mode(): em = MOD(FE(np.concatenate([z, x16, z]), sampling_rate=16000, return_tensors="pt").input_values).logits[0].log_softmax(-1)
    h = norm(TOK.decode(em.argmax(-1).tolist())); t = norm(tekst); w = t.split()
    ids = [TOK.convert_tokens_to_ids("|" if c == " " else c) for c in t]
    r = dict(h=h, we=0 if ens(t) == ens(h) else max(1, lev(w, h.split())), ce=round(lev(t.replace(" ", ""), h.replace(" ", "")) / len(t.replace(" ", "")), 3), tab=9.0, ord=[])
    if len(ids) < em.shape[0] - 2:
        ali, sc = AF.forced_align(em[None], torch.tensor([ids], dtype=torch.int32), blank=TOK.pad_token_id); sp = AF.merge_tokens(ali[0], sc[0].exp(), blank=TOK.pad_token_id)
        r["tab"] = round((em.max(-1).values.sum().item() - sc[0].sum().item()) / len(ids), 3); i = 0
        if len(sp) == len(ids):
            for o in w: s = sp[i:i + len(o)]; r["ord"].append((o, round(s[0].start * .02 - PAD, 3), round(s[-1].end * .02 - PAD, 3), round(min(q.score for q in s), 3))); i += len(o) + 1
    return r

def db(x, sr, ms=10):
    n = max(1, int(sr * ms / 1000)); c = np.concatenate([[0], np.cumsum(np.asarray(x, np.float64) ** 2)]); i = np.arange(len(x)); a, b = np.clip(i - n // 2, 0, len(x)), np.clip(i + n // 2 + 1, 0, len(x))
    return 10 * np.log10((c[b] - c[a]) / (b - a) + 1e-12)

def graenser(x, sr, r, loft=-42):
    """(start, slut, løse ender) i sekunder: talens rigtige kanter ud fra ordenes plads og lydstyrken. Løse ender er lyd uden for teksten (klik, hale)."""
    e = db(x, sr); top = e.max(); tav = e < top + loft; a, b = int(max(0, r["ord"][0][1]) * sr), int(min(len(x) / sr, r["ord"][-1][2]) * sr)
    n, m = int(.03 * sr), int(.07 * sr); c = np.concatenate([[0], np.cumsum(tav)]); i = a; j = min(b, len(x) - 1)
    while i > n and c[i] - c[i - n] < n and (a - i < .12 * sr or e[i] > top - 30): i -= 48  # svag lyd længe før første ord er åndedræt
    while j < len(x) - m and c[j + m] - c[j] < m: j += 48
    if j >= len(x) - m: j = len(x)
    loes = float(max(e[:max(0, i - n)].max(initial=-99), e[min(len(x), j + m):].max(initial=-99)) - top)
    return max(0, i) / sr, j / sr, round(loes, 1)

def mos(x, sr):
    """DNSMOS: (stemmens kvalitet, helhed), 1-5. Fanger skrattende og metalliske forsøg."""
    from speechmos import dnsmos
    y = AF.resample(torch.from_numpy(np.asarray(x, np.float32)), sr, 16000).numpy(); d = dnsmos.run(y / max(1e-6, abs(y).max()) * .5, 16000); return round(float(d["sig_mos"]), 2), round(float(d["ovrl_mos"]), 2)
