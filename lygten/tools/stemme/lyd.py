"""Færdiggør et klip: 60 ms før og 180 ms efter talen, korte fades, -19 LUFS, spids under -1,5 dB, mono AAC 48 kbit/s."""
import subprocess
import numpy as np, pyloudnorm, soundfile as sf
from scipy.ndimage import minimum_filter1d, uniform_filter1d
from scipy.signal import butter, resample_poly, sosfiltfilt
FOER, EFTER, LUFS, LOFT = .06, .18, -19.0, -2.5  # 1 dB luft til AAC

def lufs(x, sr):
    y = np.trim_zeros(x); return pyloudnorm.Meter(sr).integrated_loudness(np.tile(y, max(1, int(np.ceil(2 * sr / len(y))))))

def faerdig(x, sr, a, b, fil):
    x = sosfiltfilt(butter(2, 65, "highpass", fs=sr, output="sos"), np.asarray(x, np.float64)); z = np.zeros(sr)
    x = np.concatenate([z, x, z]); i, j = int((1 + a - FOER) * sr), int((1 + b + EFTER) * sr); y = x[i:j].copy()
    n, m, q = int(.02 * sr), int(.06 * sr), int((EFTER - .02) * sr)
    y[:n] *= np.sin(np.linspace(0, np.pi / 2, n)) ** 2; y[-q:m - q] *= np.cos(np.linspace(0, np.pi / 2, m)) ** 2; y[m - q:] = 0  # ren stilhed efter talen; modellen kan give et lille klik der
    from tekst import ARB
    fil.parent.mkdir(parents=True, exist_ok=True); w = ARB / f"_{fil.stem}.wav"; loft = LOFT
    for _ in range(5):  # AAC kan skyde over; så sænkes loftet, til den afkodede fil holder -1,5 dB
        g = LUFS - lufs(y, sr)
        for _ in range(5):
            v = y * 10 ** (g / 20); top = np.abs(resample_poly(v, 4, 1)[:4 * len(v)]).reshape(-1, 4).max(1); d = np.minimum(1, 10 ** (loft / 20) / np.maximum(top, 1e-9))
            k = int(.004 * sr) | 1; v = v * uniform_filter1d(minimum_filter1d(d, 2 * k + 1), k); u = LUFS - lufs(v, sr)
            if abs(u) < .15: break
            g += u
        sf.write(w, v, sr, subtype="PCM_16")
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(w), "-ac", "1", "-c:a", "aac", "-b:a", "48k", "-movflags", "+faststart", "-map_metadata", "-1", str(fil)], check=True)
        over = 20 * np.log10(np.abs(laes(fil, sr)).max()) + 1.5
        if over <= 0: break
        loft -= over + .2
    w.unlink(); return round(len(v) / sr, 2)

def laes(fil, sr=24000):
    return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", str(fil), "-ar", str(sr), "-ac", "1", "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).copy()
