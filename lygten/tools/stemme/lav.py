"""Indtaler med CoRal Røst-v3 (stemmen Nic). Genoptagelig: færdige forsøg springes over.
  python lav.py linjer 0-3 [nøgle-præfiks,...]     # forsøg 0..3 af linjer og titler
  python lav.py job fil.json                        # {"navn": "tekst", ...} -> raa/<navn>.wav
Flere forsøg regnes i ét hug (T3 i batch, S3Gen med alle forsøg efter hinanden adskilt af stilhed). Det er ca. fem gange hurtigere på CPU.
"""
import hashlib, json, os, random, sys, time
os.environ.update(HF_HUB_OFFLINE="1", TQDM_DISABLE="1", TOKENIZERS_PARALLELISM="false")
import numpy as np, soundfile as sf, torch, torch.nn.functional as F
from huggingface_hub import snapshot_download
from tekst import RAA, ARB, linjer
torch.set_num_threads(int(os.environ.get("TRAADE", "2")))
from chatterbox.mtl_tts import ChatterboxMultilingualTTS, punc_norm
from transformers import DynamicCache
from transformers.generation.logits_process import MinPLogitsWarper, RepetitionPenaltyLogitsProcessor, TopPLogitsWarper

REV = "7ce205cea6b3b36d9f60f18abb88ff21fa04ea0d"
FILER = ["t3_mtl23ls_v2.safetensors", "s3gen.pt", "ve.pt", "grapheme_mtl_merged_expanded_v1.json", "conds.pt", "audio_samples/00_*", "LICENSE", "README.md"]
TEMP, TOP_P, MIN_P, GENT, CFG = 0.6, 0.95, 0.05, 2.0, float(os.environ.get("CFG", "0.3"))  # modelkortets rolige indstillinger
STILLE, MELLEM = 4299, 8  # S3Gens stilhedstoken; antal mellem to forsøg
RK = int(os.environ.get("BATCH", "12"))

class Nic:
    def __init__(s):
        d = snapshot_download("CoRal-project/roest-v3-chatterbox-500m", revision=REV, allow_patterns=FILER, local_files_only=True)
        s.m = ChatterboxMultilingualTTS.from_local(d, device="cpu"); s.m.prepare_conditionals(f"{d}/audio_samples/00_nic_01_t0.8_p0.95_e0.5_c0.5_m0.05_r2.0.wav", exaggeration=0.5)
        s.m.t3.tfmr.to(torch.bfloat16); s.m.t3.tfmr.config._attn_implementation = "sdpa"

    @torch.inference_mode()
    def tokens(s, tekster):
        """Taletokens for hver tekst. Række i er betinget, række n+i er ubetinget (CFG). Forskellig længde udlignes foran med maske."""
        t3, hp, n = s.m.t3, s.m.t3.hp, len(tekster); seq = []
        for u in (0, 1):
            for t in tekster:
                k = F.pad(F.pad(s.m.tokenizer.text_to_tokens(punc_norm(t), language_id="da"), (1, 0), value=hp.start_text_token), (0, 1), value=hp.stop_text_token).long()
                e = t3.text_emb(k) * (0 if u else 1) + t3.text_pos_emb(k); b = torch.tensor([[hp.start_speech_token]])
                bos = t3.speech_emb(b) + t3.speech_pos_emb.get_fixed_embedding(0)
                seq.append(torch.cat([t3.prepare_conditioning(s.m.conds.t3), e, bos, bos], 1)[0])  # chatterbox sender selv starttokenet to gange
        L = max(map(len, seq)); x = torch.stack([F.pad(q, (0, 0, L - len(q), 0)) for q in seq]).to(torch.bfloat16)
        mask = torch.stack([F.pad(torch.ones(len(q), dtype=torch.long), (L - len(q), 0)) for q in seq]); pos = (mask.cumsum(1) - 1).clamp(min=0)
        cache, ud, slut = DynamicCache(), torch.full((n, 1), hp.start_speech_token), torch.zeros(n, dtype=torch.bool)
        lp = [RepetitionPenaltyLogitsProcessor(GENT), lambda i, l: l / TEMP, MinPLogitsWarper(MIN_P), TopPLogitsWarper(TOP_P)]
        for i in range(60 + 7 * max(map(len, tekster))):
            h = t3.tfmr(inputs_embeds=x, attention_mask=mask, position_ids=pos, past_key_values=cache, use_cache=True).last_hidden_state[:, -1].float()
            l = t3.speech_head(h); l = l[:n] + CFG * (l[:n] - l[n:])
            for p in lp: l = p(ud, l)
            ny = torch.multinomial(l.softmax(-1), 1); ny[slut] = hp.stop_speech_token
            ud = torch.cat([ud, ny], 1); slut |= ny[:, 0] == hp.stop_speech_token
            if slut.all(): break
            e = t3.speech_emb(ny) + t3.speech_pos_emb.get_fixed_embedding(i + 1); x = torch.cat([e, e]).to(torch.bfloat16)
            mask = torch.cat([mask, torch.ones(2 * n, 1, dtype=torch.long)], 1); pos = pos[:, -1:] + 1
        return [r[1:][r[1:] < 6561] for r in ud]

    @torch.inference_mode()
    def lyd(s, toks):
        st = torch.full((MELLEM,), STILLE); dele, pl, p = [st], [], MELLEM
        for t in toks: dele += [t, st]; pl.append((p, p + len(t))); p += len(t) + MELLEM
        with torch.autocast("cpu", dtype=torch.bfloat16): mel = s.m.s3gen.flow_inference(torch.cat(dele)[None], ref_dict=s.m.conds.gen, finalize=True)
        x = s.m.s3gen.hift_inference(mel.float(), None)[0][0].numpy()
        return [s.m.watermarker.apply_watermark(x[(a - 3) * 960:(b + 4) * 960].copy(), sample_rate=24000) for a, b in pl]

def main():
    if sys.argv[1] == "linjer":
        a, b = map(int, sys.argv[2].split("-")); pre = tuple(sys.argv[3].split(",")) if len(sys.argv) > 3 else ("",)
        job = [(f"{k}__{t}", x) for k, x in linjer().items() if k.startswith(pre) for t in range(a, b + 1)]
    else: job = list(json.load(open(sys.argv[2])).items())
    job = [j for j in job if not (RAA / f"{j[0]}.wav").exists()]; print(len(job), "forsøg", flush=True)
    if not job: return
    if sys.argv[1] != "linjer": job.sort(key=lambda j: len(j[1]))
    nic, t00, i = Nic(), time.time(), 0
    while i < len(job):
        del_ = job[i:i + RK]; i += len(del_); fro = int(hashlib.sha1(repr(del_).encode()).hexdigest()[:8], 16); random.seed(fro); np.random.seed(fro); torch.manual_seed(fro)
        t0 = time.time(); toks = nic.tokens([x for _, x in del_]); t1 = time.time(); ok = [(n, t) for (n, _), t in zip(del_, toks) if len(t) > 3]
        for (n, _), x in zip(ok, nic.lyd([t for _, t in ok])):
            tmp = ARB / f"_{os.getpid()}.wav"; sf.write(tmp, x, 24000); tmp.rename(RAA / f"{n}.wav")
        print(f"{i}/{len(job)} {del_[0][0]}  tokens {t1-t0:.0f}s lyd {time.time()-t1:.0f}s  {(time.time()-t00)/i:.1f}s/stk", flush=True)
if __name__ == "__main__": main()
