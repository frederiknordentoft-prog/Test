"""Bruger lyt.ens på allerede målte forsøg, når reglerne for "samme lyd" er ændret."""
import json, lyt, maal
M, T = maal.hent(), maal.linjer(); n = 0
for k, m in M.items():
    if m["we"] and lyt.ens(lyt.norm(T[k.split("__")[0]])) == lyt.ens(m["h"]): m["we"] = 0; n += 1
maal.F.write_text(json.dumps(M, ensure_ascii=False)); print(n, "ændret")
