"""Klipper et enkeltord ud af bæresætningen, så forlyden kommer hel med, og bedømmer klippet ALENE, som barnet hører det.

Før blev der klippet i den stilleste pause foran ordet. I "Ordet er sko" er det lukket mellem s og k, så klippet sagde "ko".
Nu prøves alle steder, hvor der er en dal mellem bæresætningens sidste vokal og ordet, og talegenkendelsen vælger.
"""
import re
import numpy as np
import torch
import torchaudio.functional as AF
import align, asr_check, post
from da_text import normalize

TAL = "nul et to tre fire fem seks syv otte ni ti elleve tolv tretten fjorten femten seksten sytten atten nitten tyve".split()
def ord_af_tal(s): return re.sub(r"\d+", lambda m: TAL[int(m[0])] if int(m[0]) < 21 else m[0], s)

def stille(x16, s=0.3): z = np.zeros(int(16000 * s), np.float32); return np.concatenate([z, x16, z])

def lyt(x16, text, bogstav=""):
    """bogstav: ved bogstavnavne må genkenderen også skrive selve bogstavet. (det hørte, afstand fra det rigtige pr. bogstav, sikkerhed på første bogstav). 0 = genkenderen skriver netop ordet."""
    em, _ = asr_check.emissions(stille(x16)); _m, _f, tok = asr_check.load_asr()
    ids = em.argmax(-1); bedst = em.max(-1).values.sum().item(); hoert = tok.decode(ids.tolist()).strip()
    val = [normalize(text, fold=False).strip()]; t0 = re.sub(r"\W", "", text.lower())
    if t0 in TAL: val += [str(TAL.index(t0)), t0]
    if bogstav: val.append(bogstav)
    ud = (9.0, 0.0)
    for v in {v for v in val if v}:
        t = [tok.convert_tokens_to_ids("|" if c == " " else c) for c in v]
        if len(t) >= em.shape[0]: continue
        ali, sc = AF.forced_align(em[None], torch.tensor([t], dtype=torch.int32), blank=tok.pad_token_id)
        sp = AF.merge_tokens(ali[0], sc[0].exp(), blank=tok.pad_token_id)
        ud = min(ud, ((bedst - sc[0].sum().item()) / len(t), -float(sp[0].score)))
    return ord_af_tal(hoert), round(ud[0], 3), round(-ud[1], 3)

def dale(x, sr, a, b):
    """Lokale energidale i x mellem a og b (sekunder), blødt vindue på 12 ms."""
    env = align._rms_db(x, sr, 12.0); h = int(sr * 0.005); p = np.arange(max(0, int(a * sr)), min(len(x) - 1, int(b * sr)), h); e = env[p]
    return [int(p[i]) for i in range(len(p)) if e[i] == e[max(0, i - 4):i + 5].min()]

def klip(x, sr, x16, full):
    """Alle rimelige udklip af sidste ord i full."""
    w = align.align_words(x16, full); (_, a0, a1, _), (_, b0, b1, _) = w[-2], w[-1]
    snit = dale(x, sr, a0 + 0.02, min(b1, b0 + 0.12)) or [int(a1 * sr)]
    ud = []
    for c in sorted(set(snit)):
        if len(x) - c < 0.12 * sr: continue
        y = x[c:min(len(x), int((b1 + 0.45) * sr))].copy(); n = int(sr * 0.006); y[:n] *= np.linspace(0, 1, n)
        ud.append((round(c / sr, 3), post.process(y, sr, trim_silence=False)[0]))
    return ud
def trim_ende(y, sr=post.SR, db=-50):
    e = align._rms_db(y, sr, 10.0); i = np.nonzero(e > db)[0]; return y if not len(i) else y[max(0, i[0] - int(sr * 0.012)):min(len(y), i[-1] + int(sr * 0.05))]

def bogstav(key): return {"ae": "æ", "oe": "ø", "aa": "å"}.get(key[2:], key[2:]) if key[:2] == "b." else ""

def bedste(takes, key, text, saetning, n=8):
    """De n klip af alle optagelser, der høres bedst alene. Hvert: (point, signal, det hørte, afstand, forlyd, optagelse)."""
    import soundfile as sf
    b = bogstav(key); ud = []
    for f in sorted(takes.glob(f"{key}__*.wav")):
        g = f.stem.split("__")[1]; x, sr = sf.read(f, dtype="float32")
        try: kand = klip(x, sr, asr_check.read_16k(str(f)), saetning(key, text, g[0])) if g[0] in "chk" else [(0, x)]
        except Exception as e: print("KLIP", f.name, repr(e)[:90]); continue
        for s, y in kand:
            y = trim_ende(y); d = len(y) / post.SR
            if not 0.2 < d < 1.4: continue
            h, a, p = lyt(align.to16k(y), text, b); ud.append((a + 0.6 * (1 - p) + max(0, 0.32 - d) * 1.5, y, h, a, p, g))
    return sorted(ud, key=lambda t: t[0])[:n]
