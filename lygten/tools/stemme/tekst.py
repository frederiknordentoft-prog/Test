"""Hvad der skal siges: linjer, titler og enkeltord ud fra data/historier. Ren Python, bruges af begge venvs."""
import json, os, re
from pathlib import Path

ROD = Path(__file__).resolve().parents[2]
ARB = Path(os.environ.get("STEMME_ARB", "/tmp/claude-0/s/685548506690/scratchpad/stemme"))  # wav'er og mellemresultater, uden for git
RAA = ARB / "raa"; RAA.mkdir(parents=True, exist_ok=True)

def sig(t):
    """Teksten, som den skal siges: uden replikstreg, og SIF som navn og ikke bogstaver."""
    return re.sub(r"^\s*[–—-]\s*", "", t).replace("SIF", "Sif").strip()

def linjer():
    ud = {}
    for h in range(1, 7):
        d = json.loads((ROD / f"data/historier/{h}.json").read_text())
        ud[f"titel-{h}"] = sig(d["titel"]) + "."
        for i, s in enumerate(d["sider"], 1):
            for j, l in enumerate(s["linjer"], 1): ud[f"{h}-{i}-{j}"] = sig(l)
    return ud

def ord_():
    w = {}
    for h in range(1, 7):
        d = json.loads((ROD / f"data/historier/{h}.json").read_text())
        for t in [d["titel"]] + [l for s in d["sider"] for l in s["linjer"]]:
            for o in re.findall(r"[a-zæøåé]+", t.lower()): w[o] = o.translate(str.maketrans({"æ": "ae", "ø": "oe", "å": "aa", "é": "e"}))
    return w
