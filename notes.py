"""Writes down what is played and sung, so that people can learn it: drum hits, chords and the melody."""
import hashlib
from pathlib import Path

import numpy as np

VERSION = 1
DRUMS = ("cymbals", "toms", "snare", "kick")
# How much quieter than the loud hits of the same drum a hit may be, in dB, and the drum than the whole kit. What is
# quieter is usually another drum that was not fully taken out. That happens most to the toms.
RANGE, FLOOR = {"kick": 12, "snare": 14, "toms": 9}, {"toms": 24}
MODEL = "nmp.onnx"       # Basic Pitch by Spotify, Apache 2.0
SOURCE = "https://raw.githubusercontent.com/spotify/basic-pitch/v0.4.0/basic_pitch/saved_models/icassp_2022/nmp.onnx"
SHA256 = "2c3c1d144bfa61ad236e92e169c13535c880469a12a047d4e73451f2c059a0ec"
RATE, WINDOW, OVERLAP = 22050, 43844, 30 * 256      # what the model takes: a good second at a time
FPS = 142 / ((WINDOW - OVERLAP) / RATE)             # and gives: 142 new frames for each, with 88 piano keys
LOW = 21                                            # the lowest of them
NAMES = "C C# D D# E F F# G G# A A# B".split()


# ---------- drums ----------
def hits(mono, rate=44100):
    """When something is struck in the sound of a single drum: [(seconds, loudness in dB)]."""
    hop, n = rate // 100, 1024
    x = np.pad(mono, (n // 2, n))
    frames, window = np.lib.stride_tricks.sliding_window_view(x, n)[::hop], np.hanning(n).astype(np.float32)
    rise, last = [], np.zeros((2, n // 2 + 1), np.float32)
    for part in np.array_split(frames, max(1, len(frames) // 1000)):      # piece by piece, to stay small in memory
        level = np.concatenate([last, np.log1p(20 * np.abs(np.fft.rfft(part * window, axis=1)).astype(np.float32))])
        rise.append(np.maximum(0, level[2:] - level[:-2]).mean(1))
        last = level[-2:]
    rise = np.concatenate(rise)
    if len(rise) < 50:
        return []
    power = np.convolve(np.add.reduceat(mono ** 2, np.arange(0, len(mono), hop)) / hop, np.ones(2) / 2, "same")
    around = np.convolve(rise, np.ones(41) / 41, "same") + .18 * np.percentile(rise, 99.5)
    wide = np.lib.stride_tricks.sliding_window_view(np.pad(rise, 6), 13).max(1)
    out = []
    for i in np.flatnonzero((rise >= wide) & (rise > around) & (rise > 1e-4)):
        if not out or i - out[-1][0] > 7:
            out.append((i, 10 * np.log10(power[i:i + 8].max(initial=0) + 1e-12)))
    return [(round(float(i) / 100, 2), round(float(v), 1)) for i, v in out]


def tone(mono, at, rate=44100):
    """How high a drum sounds that is struck at a moment, in Hz."""
    x = mono[int((at + .02) * rate):int((at + .2) * rate)]
    if len(x) < rate // 20:
        return 0
    loud = np.abs(np.fft.rfft(x * np.hanning(len(x)), rate))[:400]      # one value for each Hz
    return int(50 + loud[50:].argmax())


def drums(sounds):
    """`sounds` has the mono sound of each part of the drum kit. The cymbals are hard to tell apart, so they become one.
    Each of their hits still says which one it most likely was, and each hit of a tom how high it sounds."""
    whole = 10 * np.log10(sum(float(np.mean(x ** 2)) for x in sounds.values()) + 1e-12)
    found = {}
    for name, x in sounds.items():
        found[name] = h = []
        if 10 * np.log10(float(np.mean(x ** 2)) + 1e-12) < max(whole - FLOOR.get(name, 35), -75):      # only what the others left in it
            continue
        h += [a for a in hits(x) if a[1] > whole - 28]
        if h:
            loud = np.percentile([v for _, v in h], 90)
            h[:] = [a for a in h if a[1] > loud - RANGE.get(name, 18)]
    merged = []
    for t, v, name in sorted((*x, name) for name in ("hh", "ride", "crash") for x in found.pop(name, [])):
        if merged and t - merged[-1][0] < .05:
            merged[-1] = (merged[-1][0], *max((v, name), merged[-1][1:]))
        else:
            merged.append((t, v, name))
    found["cymbals"] = merged
    found["toms"] = [(t, v, tone(sounds["toms"], t)) for t, v in found.get("toms", [])]
    out = {}
    for name in DRUMS:      # loudness from 0.3 to 1, for the size of the notes
        h = found.get(name, [])
        top = max((x[1] for x in h), default=0)
        out[name] = [[t, round(max(.3, 1 + (v - top) / 25), 2), *more] for t, v, *more in h]
    return out


# ---------- tones ----------
def load_model(folder: Path):
    """The note model, downloaded when it is first needed."""
    import onnxruntime
    file = folder / MODEL
    if not file.exists():
        import requests
        data = requests.get(SOURCE, timeout=60).content
        if hashlib.sha256(data).hexdigest() != SHA256:
            raise RuntimeError("the note model could not be downloaded")
        tmp = file.with_suffix(".tmp")
        tmp.write_bytes(data)
        tmp.replace(file)
    return onnxruntime.InferenceSession(str(file), providers=["CPUExecutionProvider"])


def keys(model, mono):
    """How surely each of the 88 piano keys sounds, FPS times a second."""
    x, out = np.concatenate([np.zeros(OVERLAP // 2, np.float32), mono]), []
    name = model.get_inputs()[0].name
    for i in range(0, len(x), WINDOW - OVERLAP):
        piece = x[i:i + WINDOW]
        piece = np.pad(piece, (0, WINDOW - len(piece))).astype(np.float32)[None, :, None]
        out.append(model.run(["StatefulPartitionedCall:1"], {name: piece})[0][0][15:-15])
    return np.concatenate(out)[:int(len(mono) / RATE * FPS) + 1]


def tones(sure, low, high):
    """Folds the keys between two notes into the 12 tones of an octave."""
    return np.stack([sure[:, [k for k in range(88) if (k + LOW) % 12 == c and low <= k + LOW <= high]].sum(1) for c in range(12)], 1)


def chords(upper, bass, step=.25, calm=1.0):
    """[start, end, name] of each chord, from the keys of the instruments and of the bass. Only major and minor chords:
    those can be told from a recording, and they fit most songs. The bass decides between chords that share tones."""
    size = int(step * FPS)
    n = min(len(upper), len(bass)) // size
    if n < 4:
        return []
    mean = lambda x: x[:n * size].reshape(n, size, 12).mean(1)
    u, b = mean(tones(upper, 40, 84)), mean(tones(bass, 24, 55))
    u = np.apply_along_axis(lambda v: np.convolve(v, np.ones(3) / 3, "same"), 0, u)
    silent = u.sum(1) + b.sum(1) < .25
    u /= np.linalg.norm(u, axis=1, keepdims=True) + .05
    b /= np.linalg.norm(b, axis=1, keepdims=True) + .05
    fit, names = [], []
    for root in range(12):
        for kind, third in (("", 4), ("m", 3)):
            shape = np.full(12, -.05)
            shape[[root, (root + third) % 12, (root + 7) % 12]] = 3 ** -.5
            fit.append(u @ shape + .9 * (b[:, root] + .3 * b[:, (root + 7) % 12]))
            names.append(NAMES[root] + kind)
    fit = np.array(fit).T
    score, back = fit[0].copy(), []      # a change of chord costs `calm`, so that passing notes don't count as chords
    for now in fit[1:]:
        best = int(score.argmax())
        stay = score >= score[best] - calm
        back.append(np.where(stay, np.arange(24), best))
        score = np.where(stay, score, score[best] - calm) + now
    path = [int(score.argmax())]
    for came in back[::-1]:
        path.append(int(came[path[-1]]))
    out, second = [], size / FPS
    for i, c in enumerate(path[::-1]):
        name = None if silent[i] else names[c]
        if name and out and out[-1][2] == name and out[-1][1] == i:
            out[-1][1] = i + 1
        elif name:
            out.append([i, i + 1, name])
    return [[round(a * second, 2), round(b * second, 2), name] for a, b, name in out]


def melody(sure, mono=None):
    """[start, end, note] of what a single voice sings. The notes are MIDI numbers, 60 is the middle C.
    With the sound itself, moments without a voice are left out, where only a little of the music is heard."""
    part = sure[:, 40 - LOW:85 - LOW]
    pitch = np.arange(40, 85)
    # Sometimes the octave above or below seems as likely. The one near the notes around it is right.
    clear = np.flatnonzero(part.max(1) > .35)
    if not len(clear):
        return []
    places, sung = np.arange(0, len(part), int(FPS)), part[clear].argmax(1) + 40
    near = []
    for at in places:
        some = sung[slice(*np.searchsorted(clear, (at - 4 * FPS, at + 4 * FPS)))]
        near.append(np.median(some) if len(some) else np.median(sung))
    middle = np.interp(np.arange(len(part)), places, near)
    part = part * np.exp(-.5 * ((pitch - middle[:, None]) / 7) ** 2)
    there = part.max(1) > .15
    if mono is not None:
        at = np.minimum((np.arange(len(part) + 1) * RATE / FPS).astype(int), len(mono) - 1)
        loud = 10 * np.log10(np.add.reduceat(mono.astype(np.float64) ** 2, at[:-1]) / (RATE / FPS) + 1e-12)
        there &= loud > np.percentile(loud, 95) - 25
    out = []
    for i in np.flatnonzero(there):
        note = int(part[i].argmax()) + 40
        if out and out[-1][2] == note and i - out[-1][1] <= 4:      # a short gap within a note
            out[-1][1] = i + 1
        else:
            out.append([i, i + 1, note])
    return [[round(a / FPS, 2), round(b / FPS, 2), n] for a, b, n in out if b - a >= 5]
