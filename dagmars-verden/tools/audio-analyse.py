"""python3 tools/audio-analyse.py table FILE... | sheet OUT.png FILE... | f0 FILE... | chroma FILE...
Measures rendered WAVs: loudness, peak, DC, edges, spectral balance. 'sheet' draws one spectrogram per file with ffmpeg-free numpy + PNG."""
import sys, os, struct, zlib
import numpy as np

def read(p):
    b = open(p, 'rb').read()
    ch, sr = struct.unpack_from('<HI', b, 22)
    return np.frombuffer(b, '<f4', offset=44).reshape(-1, ch).astype(float), sr

def kweight(x, sr):
    X = np.fft.rfft(x, axis=0); f = np.fft.rfftfreq(len(x), 1 / sr)[:, None] + 1e-9
    hp = (f / 38) ** 2 / np.sqrt(1 + (f / 38) ** 4); sh = 1 + 0.585 * (f / 1500) ** 2 / (1 + (f / 1500) ** 2)
    return np.fft.irfft(X * hp * sh, len(x), axis=0)

def loud(x, sr, win):
    p = (kweight(x, sr) ** 2).sum(1); n = min(len(p), int(win * sr))
    c = np.concatenate([[0], np.cumsum(p)]); m = (c[n:] - c[:-n]) / n
    return -0.691 + 10 * np.log10(m + 1e-12)

def row(p):
    x, sr = read(p); m = x.mean(1); S = np.abs(np.fft.rfft(m * np.hanning(len(m)))) ** 2 + 1e-20; f = np.fft.rfftfreq(len(m), 1 / sr)
    band = [10 * np.log10(S[(f >= a) & (f < b)].sum() / S.sum() + 1e-9) for a, b in ((0, 120), (120, 400), (400, 1500), (1500, 5000), (5000, 24000))]
    mom = loud(x, sr, 0.4); short = loud(x, sr, 0.06)
    return dict(name=os.path.basename(p)[:-4], s=len(x) / sr, nan=int(np.isnan(x).sum()), peak=20 * np.log10(np.abs(x).max() + 1e-9), mom=mom.max(), mean=mom[mom > mom.max() - 20].mean(),
        fast=short.max(), dc=np.abs(x.mean(0)).max(), a=np.abs(x[0]).max(), z=np.abs(x[-1]).max(), cen=(S * f).sum() / S.sum(), band=band)

def table(ps):
    print(f"{'name':28}{'sec':>6}{'peak':>7}{'60ms':>7}{'400ms':>7}{'mean':>7}{'dc':>9}{'start':>8}{'end':>8}{'cent':>6}   <120  <400  <1k5   <5k   >5k")
    for p in ps:
        d = row(p)
        print(f"{d['name'][:27]:28}{d['s']:6.2f}{d['peak']:7.1f}{d['fast']:7.1f}{d['mom']:7.1f}{d['mean']:7.1f}{d['dc']:9.5f}{d['a']:8.4f}{d['z']:8.4f}{d['cen']:6.0f}  " + ''.join(f'{b:6.1f}' for b in d['band']) + ('  NAN' if d['nan'] else ''))

RAMP = np.array([[11, 13, 26], [58, 28, 92], [150, 44, 96], [226, 96, 52], [250, 190, 80], [255, 252, 225]], float)
def gram(p, w, h, top=12000.0, low=60.0):
    x, sr = read(p); m = x.mean(1); n = 2048; m = np.concatenate([np.zeros(n // 2), m, np.zeros(n)])
    at = np.linspace(0, len(m) - n - 1, w).astype(int); win = np.hanning(n)
    S = np.abs(np.fft.rfft(np.stack([m[i:i + n] for i in at]) * win, axis=1)); f = np.geomspace(low, min(top, sr / 2 - 100), h)
    k = f * n / sr; lo = np.floor(k).astype(int); fr = k - lo
    d = 20 * np.log10(S[:, lo] * (1 - fr) + S[:, np.minimum(lo + 1, S.shape[1] - 1)] * fr + 1e-7); d = np.clip((d - d.max() + 72) / 72, 0, 1).T[::-1] * 5
    i = np.minimum(d.astype(int), 4)
    return RAMP[i] + (RAMP[i + 1] - RAMP[i]) * (d - i)[..., None]

def png(path, a):
    a = np.clip(a, 0, 255).astype(np.uint8); h, w, _ = a.shape; raw = b''.join(b'\0' + a[y].tobytes() for y in range(h))
    ck = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d))
    open(path, 'wb').write(b'\x89PNG\r\n\x1a\n' + ck(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0)) + ck(b'IDAT', zlib.compress(raw)) + ck(b'IEND', b''))

def sheet(out, ps):
    cols = 1 if len(ps) == 1 else min(5, int(np.ceil(np.sqrt(len(ps))))); w, h = (1500, 420) if cols == 1 else (1600 // cols, 200)
    rows = -(-len(ps) // cols); a = np.full((rows * (h + 6), cols * (w + 6), 3), 235.0)
    for i, p in enumerate(ps):
        y, x = divmod(i, cols); a[y * (h + 6):y * (h + 6) + h, x * (w + 6):x * (w + 6) + w] = gram(p, w, h)
        print(f"row {y + 1} col {x + 1}: {os.path.basename(p)}")
    png(out, a)

def f0(ps):
    for p in ps:
        x, sr = read(p); m = x.mean(1); m = m[int(.05 * sr):]; n = len(m) * 4; S = np.abs(np.fft.rfft(m * np.hanning(len(m)), n)); want = 440 * 2 ** ((int(p.split('-')[-1][:-4]) - 69) / 12)
        a, b = int(want * .97 * n / sr), int(want * 1.03 * n / sr); w = S[a:b] ** 2; got = (w * np.arange(a, b)).sum() / w.sum() * sr / n
        print(f"{os.path.basename(p):24} want {want:8.2f} got {got:8.2f}  {1200 * np.log2(got / want):+6.1f} cent")

def chroma(ps, win=4.0):
    names = 'C C# D D# E F F# G G# A A# B'.split()
    for p in ps:
        x, sr = read(p); m = x.mean(1); n = int(win * sr); print(os.path.basename(p))
        for i in range(0, len(m) - n + 1, n):
            S = np.abs(np.fft.rfft(m[i:i + n] * np.hanning(n))) ** 2; f = np.fft.rfftfreq(n, 1 / sr); c = {}
            pk = [k for k in range(int(60 * win), int(1500 * win)) if S[k] == S[max(0, k - 6):k + 7].max()]
            for k in sorted(pk, key=lambda k: -S[k])[:9]: q = 69 + 12 * np.log2(f[k] / 440); c[int(round(q))] = 10 * np.log10(S[k])
            top = max(c.values()); print(f'{i / sr:5.0f}s ' + '  '.join(f'{names[q % 12]}{q // 12 - 1}:{v - top:.0f}' for q, v in sorted(c.items()) if v > top - 26))

if __name__ == '__main__':
    cmd, args = sys.argv[1], sys.argv[2:]
    if cmd == 'sheet': sheet(args[0], args[1:])
    else: {'table': table, 'f0': f0, 'chroma': chroma}[cmd](args)
