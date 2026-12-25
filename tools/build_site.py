"""Puts the website together in _site: the page, the app's own drawing code, and the demo song."""
import json
import os
import shutil
import sys
import tempfile
from pathlib import Path

import numpy as np
import soundfile as sf

ROOT = Path(__file__).parent.parent
OUT = ROOT / "_site"
FROM, TO, BARS = 4.0, 8.0, 150      # the part of the song that is shown taken apart

os.environ["KARAOKE_HOME"] = tempfile.mkdtemp()
sys.path.insert(0, str(ROOT / "tools"))
import make_demo

shutil.rmtree(OUT, ignore_errors=True)
shutil.copytree(ROOT / "site", OUT, dirs_exist_ok=True)
for name in ("show.js", "sync.js", "words.js", "i18n.js", "style.css", "bricolage.woff2", "bricolage-OFL.txt"):
    shutil.copy2(ROOT / "static" / name, OUT)
song = make_demo.make()
data, peaks = json.loads((song / "lyrics.json").read_text("utf8")), {}
for name in ("vocals", "instrumental"):
    x, rate = sf.read(song / f"{name}.flac")
    sf.write(OUT / f"{name}.flac", x[:, 0], rate, subtype="PCM_16")
    part = np.abs(x[int(FROM * rate):int(TO * rate), 0])
    top = np.array([p.max() for p in np.array_split(part, BARS)])
    peaks[name] = [round(float(p), 3) for p in top / top.max()]
(OUT / "lyrics.json").write_text(json.dumps({**data, "from": FROM, "to": TO, "peaks": peaks}), "utf8")
shutil.rmtree(os.environ["KARAOKE_HOME"])
print("Website written to", OUT)
