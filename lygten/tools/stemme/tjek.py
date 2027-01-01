"""Slutkontrol af de filer, barnet hører: afkoder hver mp3 og måler lydstyrke, spids, stilhed i enderne og hvad genkenderen hører."""
import json, collections
import numpy as np
import lyd, lyt
from tekst import ROD, linjer
J, T = json.loads((ROD / "data/stemme.json").read_text()), linjer(); L, F = [], 0
for k, s in J["linjer"].items():
    x = lyd.laes(ROD / f"public/stemme/{k}.mp3"); e = lyt.db(x, 24000); i = np.nonzero(e > e.max() - 42)[0]; r = lyt.lyt(x, 24000, T[k]); u = lyd.lufs(x.astype(float), 24000); p = 20 * np.log10(abs(x).max())
    L.append((u, p, i[0] / 24, (len(x) - i[-1]) / 24, len(T[k].split()) / (i[-1] - i[0]) * 24000)); F += r["we"] == 0
    if r["we"] or p > -1.5 or abs(u + 19) > 1 or abs(len(x) / 24000 - s) > .1: print(k, T[k], "|", r["h"], "| tab", r["tab"], f"{u:.1f} LUFS spids {p:.1f} dB")
L = np.array(L); print(len(L), "filer;", F, "med fuldt match. LUFS, spids, ms før, ms efter, ord/s: median", np.round(np.median(L, 0), 1), "min", np.round(L.min(0), 1), "maks", np.round(L.max(0), 1))
