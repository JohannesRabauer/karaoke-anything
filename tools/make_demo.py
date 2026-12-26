"""Creates a small public-domain demo song, without AI models or a graphics card.

Handy for trying the player, and used for the tests and the screenshots.
"""
import json
import sys
import time
from pathlib import Path

import numpy as np
import soundfile as sf

sys.path.insert(0, str(Path(__file__).parent.parent))
import pipeline

ID = "demo_twinkl"
RATE = 44100
BEAT = 0.5
C, D, E, F, G, A = 60, 62, 64, 65, 67, 69
TUNE = [  # words with their notes; the last note of each line is held twice as long (Jane Taylor, 1806)
    ("Twinkle, twinkle, little star,", [2, 2, 2, 1], [C, C, G, G, A, A, G]),
    ("How I wonder what you are!", [1, 1, 2, 1, 1, 1], [F, F, E, E, D, D, C]),
    ("Up above the world so high,", [1, 2, 1, 1, 1, 1], [G, G, F, F, E, E, D]),
    ("Like a diamond in the sky.", [1, 1, 2, 1, 1, 1], [G, G, F, F, E, E, D]),
    ("Twinkle, twinkle, little star,", [2, 2, 2, 1], [C, C, G, G, A, A, G]),
    ("How I wonder what you are!", [1, 1, 2, 1, 1, 1], [F, F, E, E, D, D, C]),
]


# One vowel for each note, so that the made-up singer sounds a little like singing.
VOWELS = ["I@I@I@A", "aaVoVuA", "V@V@3Oa", "a@aOI@a", "I@I@I@A", "aaVoVuA"]
FORMANTS = {"I": (390, 1990, 2550), "@": (500, 1500, 2500), "A": (730, 1090, 2440), "a": (700, 1500, 2500), "V": (640, 1190, 2390),
            "o": (570, 840, 2410), "u": (300, 870, 2240), "3": (490, 1350, 1690), "O": (450, 900, 2600)}


def shaped(wave, seconds):
    t = np.arange(len(wave)) / RATE
    return wave * np.minimum(1, t / 0.02) * np.minimum(1, (seconds - t) / 0.06)


def tone(note, seconds, shape):
    t = np.arange(int(seconds * RATE)) / RATE
    phase = 2 * np.pi * 440 * 2 ** ((note - 69) / 12) * t
    return shaped(sum(a * np.sin((k + 1) * phase) for k, a in enumerate(shape)), seconds)


def sing(note, seconds, vowel):
    t = np.arange(int(seconds * RATE)) / RATE
    f = 440 * 2 ** ((note - 69) / 12)
    phase = 2 * np.pi * f * t + 0.3 * np.minimum(1, t / 0.3) * np.sin(2 * np.pi * 5.5 * t)
    loud = lambda h: sum(g * np.exp(-(((h - c) / w) ** 2)) for c, g, w in zip(FORMANTS[vowel], (1, .5, .25), (110, 160, 220)))
    wave = sum((loud(k * f) + .05) / k ** .35 * np.sin(k * phase) for k in range(1, int(4500 / f)))
    return shaped(wave / np.abs(wave).max(), seconds)


def make():
    start = 8 * BEAT
    total = start + len(TUNE) * 8 * BEAT + 2
    voice, music = np.zeros(int(total * RATE)), np.zeros(int(total * RATE))

    def put(track, at, sound):
        i = int(at * RATE)
        track[i:i + len(sound)] += sound[:len(track) - i]

    lines = []
    for n, (text, sizes, notes) in enumerate(TUNE):
        t, k, words = start + n * 8 * BEAT, 0, []
        for word, size in zip(text.split(), sizes):
            begin, marks = t, []
            for _ in range(size):
                length = BEAT * (2 if k == len(notes) - 1 else 1)
                put(voice, t, 0.32 * sing(notes[k], length * 0.94, VOWELS[n][k]))
                marks.append(t)
                t += length
                k += 1
            chars = np.interp(np.arange(len(word)), np.linspace(0, len(word), size + 1), marks + [t])
            words.append({"t": word, "s": begin, "e": round(t - 0.03, 3), "c": [round(float(c), 3) for c in chars]})
        lines.append({"n": n, "text": text, "start": words[0]["s"], "end": words[-1]["e"], "score": 0, "words": words})
    rng = np.random.default_rng(1)
    for b in range(int(total / BEAT) - 1):
        kick = np.arange(int(0.2 * RATE)) / RATE
        put(music, b * BEAT, 0.6 * np.sin(2 * np.pi * 55 * kick + 6 * np.exp(-kick * 40)) * np.exp(-kick * 18))
        put(music, (b + 0.5) * BEAT, 0.05 * rng.normal(size=int(0.04 * RATE)) * np.linspace(1, 0, int(0.04 * RATE)))
        for note in ((48, 64, 67), (53, 65, 69), (55, 62, 67), (48, 64, 67))[b // 4 % 4]:
            put(music, b * BEAT, 0.05 * tone(note, BEAT * 0.9, [1, 0.3, 0.1]))

    folder = pipeline.SONGS / ID
    folder.mkdir(parents=True, exist_ok=True)
    for name, x in (("vocals", voice), ("instrumental", music)):
        sf.write(folder / f"{name}.flac", np.clip(np.stack([x, x], 1), -1, 1), RATE, subtype="PCM_16")
    heard = {"language": "en", "segments": [{"text": l["text"], "start": l["start"], "end": l["end"], "logprob": -0.1, "silent": 0,
                                            "words": [(w["t"], w["s"], w["e"]) for w in l["words"]]} for l in lines]}
    meta = {"id": ID, "title": "Twinkle, Twinkle, Little Star", "artist": "Traditional", "track": "Twinkle, Twinkle, Little Star",
            "duration": round(total, 2), "video": None, "cover": False, "added": time.time(), "ready": True}
    lyrics = {"language": "en", "source": {"kind": "user"}, "lines": lines}
    for name, data in (("heard", heard), ("meta", meta), ("lyrics", lyrics), ("beats", [b * BEAT for b in range(int(total / BEAT) - 1)])):
        (folder / f"{name}.json").write_text(json.dumps(data), "utf8")
    return folder


if __name__ == "__main__":
    print("Demo song written to", make())
