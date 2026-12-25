"""Word- and letter-level lyric timing.

A CTC acoustic model (Meta MMS, 1100+ languages) scores every letter for every 20 ms of the
isolated vocals. A Viterbi search then finds the best path of the known lyrics through those
scores. If rough line times are known (LRC), they act as a soft hint, never as a hard limit.
"""
import re
import unicodedata

import numpy as np

SR = 16000
HOP = 320
FRAME = HOP / SR
_model = None
_uroman = None


def _device():
    import torch
    return "cuda" if torch.cuda.is_available() else "cpu"


def _cut(e, skip, want):
    """The `want` frames after the first `skip`. The model returns slightly fewer frames than the sound has,
    so the last one is repeated, even when a song ends just after a chunk begins."""
    e = e[min(skip, len(e) - 1):][:want]
    return np.pad(e, ((0, want - len(e)), (0, 0)), mode="edge")


def emissions(wav16k: np.ndarray) -> np.ndarray:
    """Log-probabilities (frames, labels), computed in overlapping chunks to bound GPU memory."""
    import torch
    import torchaudio
    global _model
    if _model is None:
        _model = torchaudio.pipelines.MMS_FA.get_model(with_star=False).eval()
    dev = _device()
    _model.to(dev)
    chunk, ctx = 20 * SR, 2 * SR
    out = []
    with torch.inference_mode():
        for s in range(0, len(wav16k), chunk):
            a, b = max(0, s - ctx), min(len(wav16k), s + chunk + ctx)
            x = torch.from_numpy(np.ascontiguousarray(wav16k[a:b])).float()
            if len(x) < SR:
                x = torch.nn.functional.pad(x, (0, SR - len(x)))
            with torch.autocast(dev, dtype=torch.float16, enabled=dev == "cuda"):
                e, _ = _model(x[None].to(dev))
            e = torch.log_softmax(e.float(), -1)[0].cpu().numpy()
            want = int(np.ceil(min(chunk, len(wav16k) - s) / HOP))
            out.append(_cut(e, (s - a) // HOP, want))
    _model.to("cpu")
    if dev == "cuda":
        torch.cuda.empty_cache()
    return np.concatenate(out)


# The letters the MMS model knows, in the order of its outputs. The first one means "nothing new".
LETTERS = {c: i for i, c in enumerate("-aienoutsrmkldghybpwcvjzf'qx")}


def spell(word: str, lang: str) -> list[tuple[int, str]]:
    """Romanised letters of a word, each with the index of the character it came from."""
    global _uroman
    if re.search(r"\d", word):
        try:
            from num2words import num2words
            said = re.sub(r"\d+", lambda m: " " + num2words(int(m[0]), lang=lang) + " ", word)
        except (NotImplementedError, OverflowError, ValueError):
            said = word
        letters = re.sub(r"[^a-z]", "", _ascii(said, lang))
        return [(min(len(word) - 1, i * len(word) // max(1, len(letters))), c)
                for i, c in enumerate(letters)]
    out = []
    if all(ord(c) < 0x250 or not c.isalpha() for c in word):
        for i, ch in enumerate(word):
            out += [(i, c) for c in re.sub(r"[^a-z']", "", _ascii(ch, lang))]
    else:
        if _uroman is None:
            import uroman
            _uroman = uroman.Uroman()
        letters = re.sub(r"[^a-z']", "", str(_uroman.romanize_string(word)).lower())
        out = [(min(len(word) - 1, i * len(word) // max(1, len(letters))), c)
               for i, c in enumerate(letters)]
    return out if any(c != "'" for _, c in out) else []


def _ascii(s: str, lang: str) -> str:
    s = s.lower().replace("ß", "ss").replace("’", "'").replace("æ", "ae").replace("ø", "o")
    if lang == "de":
        s = s.replace("ä", "ae").replace("ö", "oe").replace("ü", "ue")
    return unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()


def viterbi(logp, tokens, breaks, window=None, star=-1.5, tol=0.6, slope=3.0, cap=12.0):
    """Best CTC path. Returns first and last frame of each token.

    breaks[i]  True if a new line starts at token i; other sounds are tolerated there.
    window     optional (S, 2) array of expected [start, end] frames for each token.
    """
    T, S = len(logp), len(tokens)
    N = 2 * S + 1
    labels = np.zeros(N, int)
    labels[1::2] = tokens
    skip = np.zeros(N, bool)
    skip[3::2] = np.asarray(tokens[1:]) != np.asarray(tokens[:-1])
    gap = np.zeros(N, bool)
    gap[0:-1:2] = breaks
    gap[0] = gap[-1] = True
    if window is not None:
        w = np.repeat(np.asarray(window, float), 2, axis=0)
        w = np.vstack([w, w[-1]])
        lo, hi = w[:, 0] - tol / FRAME, w[:, 1] + tol / FRAME
        k = slope * FRAME
        token_state = np.arange(N) % 2 == 1
    logp = logp.astype(np.float32)
    inf = np.float32(-np.inf)
    score = np.full(N, inf, np.float32)
    score[0] = score[1] = 0
    p1, p2 = np.full(N, inf, np.float32), np.full(N, inf, np.float32)
    back = np.zeros((T, N), np.int8)
    for t in range(T):
        if t:
            p1[1:] = score[:-1]
            p2[2:] = np.where(skip[2:], score[:-2], inf)
            b = back[t]
            b[p1 > score] = 1
            np.maximum(score, p1, out=score)
            b[p2 > score] = 2
            np.maximum(score, p2, out=score)
        e = logp[t, labels]
        e[gap] = np.maximum(e[gap], star)
        if window is not None:
            off = np.maximum(np.maximum(lo - t, t - hi), 0) * k
            e -= np.where(token_state, np.minimum(off, cap), 0).astype(np.float32)
        score += e
    j = N - 1 if score[N - 1] >= score[N - 2] else N - 2
    first, last = np.full(S, -1), np.full(S, -1)
    for t in range(T - 1, -1, -1):
        if j % 2:
            i = j // 2
            first[i] = t
            if last[i] < 0:
                last[i] = t
        j -= int(back[t, j])
    return first, last


def loudness(wav16k):
    n = int(np.ceil(len(wav16k) / HOP))
    x = np.pad(wav16k, (0, n * HOP - len(wav16k))).reshape(n, HOP)
    rms = np.sqrt((x ** 2).mean(1) + 1e-12)
    return np.convolve(rms, np.ones(3) / 3, "same")


def align(logp, lines, lang="en", line_times=None, loud=None, lead=0.0, **kw):
    """Time every word of `lines` (list of strings).

    line_times  optional [(start, end)] in seconds per line, already shifted to this recording.
    Returns [{n (index in `lines`), text, start, end, words: [{t, s, e, c: [per-character start times]}]}] and
    each line gets `score`, the mean log-probability of its letters (0 is perfect).
    """
    dic = LETTERS
    toks, owner, breaks, win, words = [], [], [], [], []
    for li, line in enumerate(lines):
        start = True
        for w in line.split():
            wi = len(words)
            words.append({"line": li, "t": w})
            for ci, c in spell(w, lang):
                if c not in dic:
                    continue
                toks.append(dic[c])
                owner.append((wi, ci))
                breaks.append(start)
                start = False
                if line_times:
                    win.append(line_times[li])
    if not toks:
        return []
    window = np.array(win) / FRAME if line_times else None
    if len(logp) < len(toks) * 1.2:
        raise ValueError("The lyrics are too long for this recording")
    f, l = viterbi(logp, toks, breaks, window, **kw)

    for (wi, ci), a, b, tk in zip(owner, f, l, toks):
        w = words[wi]
        w.setdefault("chars", []).append((ci, a))
        w["last"] = b
        w.setdefault("lp", []).append(float(logp[a:b + 1, tk].max()))

    # The model marks where a letter begins, not how long a note is held, so stretch each word
    # until the voice fades or the next word begins.
    voiced = [w for w in words if "chars" in w]
    for i, w in enumerate(voiced):
        s, end = w["chars"][0][1], w["last"] + 2
        limit = voiced[i + 1]["chars"][0][1] if i + 1 < len(voiced) else len(logp)
        if loud is not None:
            ref = loud[s:end + 1].max() * 0.18
            stop = min(limit, end + int(6 / FRAME), len(loud))
            while end < stop and loud[end] > ref:
                end += 1
        w["s"], w["e"] = s * FRAME - lead, max(min(end, limit), s + 2) * FRAME - lead

    out = []
    for li, line in enumerate(lines):
        ws = [w for w in words if w["line"] == li]
        timed = [w for w in ws if "s" in w]
        if not timed:
            continue
        for i, w in enumerate(ws):       # words without letters, e.g. a lone dash
            if "s" not in w:
                near = next((x["s"] for x in ws[i:] if "s" in x), None)
                w["s"] = w["e"] = ws[i - 1]["e"] if i else near
        res = []
        for w in ws:
            n = len(w["t"])
            xs, ys = [], []
            for ci, a in w.get("chars", []):
                if not xs or ci > xs[-1]:
                    xs.append(ci)
                    ys.append(a * FRAME - lead)
            xs, ys = xs + [n], ys + [w["e"]]
            c = [round(float(v), 3) for v in np.interp(range(n), xs, ys)]
            res.append({"t": w["t"], "s": round(w["s"], 3), "e": round(w["e"], 3), "c": c})
        lp = [p for w in ws for p in w.get("lp", [])]
        out.append({"n": li, "text": line, "start": res[0]["s"], "end": res[-1]["e"],
                    "score": round(float(np.mean(lp)), 2), "words": res})
    return out


def _quality(timed):
    return float(np.mean([l["score"] for l in timed])) if timed else -99.0


def align_checked(logp, lines, lang, line_times, loud):
    """Align with the line-time hints, unless they fit the sound clearly worse than no hints.

    Hints rescue songs with loud or unclear vocals, but a repeated chorus matched to the wrong
    place can make them point 15 seconds off. The acoustic score tells the two cases apart.
    """
    free = align(logp, lines, lang, None, loud)
    if not line_times:
        return free
    led = align(logp, lines, lang, line_times, loud)
    return led if _quality(led) > _quality(free) - 0.2 else free


def fit(logp, lines, lang="en"):
    """How well these lyrics suit the recording: median line score, 0 is perfect."""
    try:
        timed = align(logp, lines, lang)
    except ValueError:
        return -99.0
    return float(np.median([l["score"] for l in timed])) if timed else -99.0
