"""Find lyrics for a video on LRCLIB and check them against what is actually sung."""
import re
import time
import unicodedata
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from random import random

import numpy as np
import requests

API = "https://lrclib.net/api/search"
HEADERS = {"User-Agent": "karaoke-local/0.1"}

NOISE = re.compile(
    r"official|offiziell\w*|musikvideo|music\s*video|lyrics?\b|lyric video|\bvideo\b|\baudio\b|\b4k\b|\bhd\b|\bhq\b|"
    r"remaster\w*|visuali[sz]er|songtext|\bmv\b|\buhd\b|full\s*song|mit text|\b1080p\b|\b(19|20)\d\d\b", re.I)


def norm(s):
    s = s.lower().replace("ß", "ss").replace("ä", "ae").replace("ö", "oe").replace("ü", "ue")
    s = unicodedata.normalize("NFKD", s)
    return [w for w in re.findall(r"\w+", re.sub(r"['’`]", "", s)) if w]


def guess_song(info):
    """(artist, track) from a file's tags, falling back to picking its name apart."""
    if info.get("track") and info.get("artist"):
        return info["artist"].split(",")[0].strip(), info["track"].strip()
    title = info.get("title") or ""
    title = re.sub(r"[(\[{][^)\]}]*[)\]}]", lambda m: " " if NOISE.search(m[0]) else m[0], title)
    title = re.sub(r"[\"“”„«»]", " ", title)
    parts = [p.strip() for p in re.split(r"\s+[-–—|:~]+\s+|\s*//\s*|\s*\|\s*", title) if p.strip()]
    parts = [re.sub(r"\s+", " ", NOISE.sub(" ", p)).strip(" -–—|.,~:") for p in parts]
    parts = [p for p in parts if p]
    if len(parts) >= 2:
        return parts[0], parts[1]
    return (info.get("artist") or "").strip(), info.get("track") or (parts[0] if parts else title)


def search(artist, track):
    artist = re.split(r"\s+(?:feat|ft|featuring)\b\.?|\s+x\s+", artist, flags=re.I)[0].strip()
    bare = re.sub(r"\s*[(\[].*?[)\]]|\s+(feat|ft)\.?\s.*$", "", track, flags=re.I).strip() or track
    queries = [{"track_name": bare, "artist_name": artist}, {"q": f"{artist} {bare}"}]
    if bare != track:
        queries.append({"q": f"{artist} {track}"})
    queries.append({"q": bare})
    if not artist:
        queries = queries[-1:]

    def run(q):
        for again in range(4):
            try:
                r = requests.get(API, params=q, headers=HEADERS, timeout=20)
                if r.status_code == 429:      # too many questions at once: wait as long as they ask us to
                    wait = r.headers.get("Retry-After", "")
                    time.sleep(min(10, int(wait) if wait.isdigit() else 1) + again * random())
                    continue
                r.raise_for_status()
                return r.json()
            except (requests.RequestException, ValueError):
                pass
        return []

    with ThreadPoolExecutor(4) as ex:
        found = [x for r in ex.map(run, queries) for x in r]
    seen, out = set(), []
    for x in found:
        if x["id"] in seen or x.get("instrumental") or not (x.get("syncedLyrics") or x.get("plainLyrics")):
            continue
        seen.add(x["id"])
        out.append({"id": x["id"], "artist": x["artistName"], "track": x["trackName"],
                    "duration": x.get("duration") or 0, "lines": parse(x.get("syncedLyrics") or x["plainLyrics"])})
    return [c for c in out if c["lines"]]


CREDIT = re.compile(r"^(lyrics?|music|written|composed|produced|text|musik|songwriters?)\b.{0,12}(:|\bby\b|\bvon\b)", re.I)


def parse(text):
    """LRC or plain text -> [{text, start, end}], times None if unknown."""
    rows = []
    for raw in text.splitlines():
        stamps = re.findall(r"\[(\d+):(\d+(?:[.:]\d+)?)\]", raw)
        body = re.sub(r"\[[^\]]*\]|<\d+:\d+(?:\.\d+)?>", "", raw)
        body = re.sub(r"^\s*[♪♫*]+|[♪♫*]+\s*$", "", body)
        body = re.sub(r"\((?:\d+x|x\d+)\)", "", body)
        body = re.sub(r"\s+", " ", body).strip()
        if CREDIT.match(body):
            body = ""
        for m, s in stamps:
            rows.append((int(m) * 60 + float(s.replace(":", ".")), body))
        if not stamps:
            rows.append((None, body))
    if any(t is not None for t, _ in rows):
        rows = sorted((r for r in rows if r[0] is not None), key=lambda r: r[0])
    out = []
    for i, (t, body) in enumerate(rows):
        if not re.search(r"\w", body):
            continue
        end = None
        if t is not None:
            end = next((u for u, _ in rows[i + 1:] if u > t), t + 6)
            end = min(end, t + 15)
        out.append({"text": body, "start": t, "end": end})
    return out


def _pair(a, b):
    """Best way to lay two word lists side by side, in order: [(position in a, position in b)].

    Repeated choruses make many words match in many places, so the whole song is weighed at once, and words that
    follow each other in both lists count more than scattered ones.
    """
    n = len(b)
    where = {}
    for j, w in enumerate(b, 1):
        where.setdefault(w, []).append(j)
    best, run, steps = [0.0] * (n + 1), [0.0] * (n + 1), []
    for w in a:
        met = [0.0] * (n + 1)      # score if this word is paired with word j of b
        for j in where.get(w, ()):
            met[j] = max(best[j - 1] + 1, run[j - 1] + 1.5 if run[j - 1] else 0)
        row, step = [0.0] * (n + 1), bytearray(n + 1)
        for j in range(1, n + 1):
            row[j], step[j] = max((met[j], 2), (best[j], 1), (row[j - 1], 0))
        chained = bytearray(j > 0 and run[j - 1] > 0 and met[j] == run[j - 1] + 1.5 for j in range(n + 1))
        steps.append((step, chained))
        best, run = row, met
    out, i, j, forced = [], len(a), n, False
    while i and j:
        step, chained = steps[i - 1]
        if forced or step[j] == 2:
            out.append((i - 1, j - 1))
            forced = bool(chained[j])
            i, j = i - 1, j - 1
        elif step[j] == 1:
            i -= 1
        else:
            j -= 1
    return out[::-1]


def match(lines, heard):
    """Compare lyric lines with transcribed words [(word, start, end)].

    Returns (similarity 0..1, per-line list of (lyric word position, heard time)).
    """
    lw = [(w, i, k) for i, l in enumerate(lines) for k, w in enumerate(norm(l["text"]))]
    hw = [(w, s) for word, s, _ in heard for w in norm(word)]
    hits = [[] for _ in lines]
    if not lw or not hw:
        return 0.0, hits
    pairs = _pair([w for w, _, _ in lw], [w for w, _ in hw])
    for a, b in pairs:
        hits[lw[a][1]].append((lw[a][2], hw[b][1]))
    return 2 * len(pairs) / (len(lw) + len(hw)), hits


def word_times(lines, heard, near=None, slack=0.5):
    """When each word of each line was heard: per line one (start, end) or None for every word in it.

    Only words heard in a row are trusted, because a lone "you" may be any "you" in the song. If rough line times
    `near` are known, the words must also fall into them, or else they belong to another chorus.
    """
    lw = [(w, i, k) for i, l in enumerate(lines) for k, word in enumerate(l["text"].split()) for w in norm(word)]
    hw = [(w, s, e) for word, s, e in heard for w in norm(word)]
    out = [[None] * len(l["text"].split()) for l in lines]
    pairs = _pair([w[0] for w in lw], [w[0] for w in hw])
    runs, last = [], None
    for a, b in pairs:
        if last != (a - 1, b - 1):
            runs.append([])
        runs[-1].append((a, b))
        last = a, b
    for a, b in (p for r in runs if len(r) >= 3 for p in r):
        _, i, k = lw[a]
        _, s, e = hw[b]
        if near and not near[i][0] - slack <= s <= near[i][1] + slack:
            continue
        out[i][k] = (min(s, out[i][k][0]), e) if out[i][k] else (s, e)
    return out


def agreement(timed, heard):
    """Share of the heard words that the timed lines place within 0.6 seconds of where they were heard."""
    at = {}
    for l in timed:
        for w in l["words"]:
            for n in norm(w["t"]):
                at.setdefault(n, []).append(w["s"])
    near = [any(abs(s - t) < 0.6 for t in at.get(n, ())) for word, s, _ in heard for n in norm(word)]
    return sum(near) / max(1, len(near))


def pick(cands, heard, duration, artist="", track=""):
    """Best lyrics for this recording, judged mainly by what the singer was heard to sing."""
    best = None
    want = set(norm(artist + " " + track))
    # Many entries hold the same text, and comparing word by word takes a moment, so rule out the hopeless ones first.
    said = Counter(n for w in heard for n in norm(w[0]))
    def shared(c):
        c["words"] = Counter(n for l in c["lines"] for n in norm(l["text"]))
        return 2 * (said & c["words"]).total() / max(1, said.total() + c["words"].total())
    for c in sorted(cands, key=shared, reverse=True)[:15]:
        sim, hits = match(c["lines"], heard)
        timed = c["lines"][0]["start"] is not None
        have = set(norm(c["artist"] + " " + c["track"]))
        title = len(want & have) / max(1, len(want | have))
        gap = abs(c["duration"] - duration) if c["duration"] else 60
        rank = sim + 0.08 * timed + 0.05 * title + 0.05 * max(0, 1 - gap / 20)
        if best is None or rank > best["rank"]:
            best = {**c, "sim": sim, "hits": hits, "rank": rank}
    return best


def by_title(cands, duration, artist, track):
    """Best candidate judged by name and length only, for singing that can't be transcribed."""
    want, fits = set(norm(artist + " " + track)), []
    for c in cands:
        have = set(norm(c["artist"] + " " + c["track"]))
        close = len(want & have) / max(1, len(want | have))
        gap = abs(c["duration"] - duration) if c["duration"] else 60
        if close >= 0.6 and gap < 15:
            fits.append((close + 0.2 * (c["lines"][0]["start"] is not None) - gap / 50, c))
    return max(fits, key=lambda f: f[0])[1] if fits else None


def expected_times(lines, hits, duration):
    """Rough [start, end] for each line in this recording, or None if nothing is known.

    The video may start later than the album version or contain extra scenes, so the shift between
    LRC time and heard time is followed along the song instead of assumed constant.
    """
    sure = [i for i, (l, h) in enumerate(zip(lines, hits)) if len(h) >= max(2, 0.6 * len(norm(l["text"])))]
    if len(sure) < 4:
        return None
    if lines[0]["start"] is None:
        return _between(lines, hits, sure, duration)
    pos = [i for i in sure if hits[i][0][0] == 0]
    if len(pos) < 4:
        return None
    return follow(lines, pos, [hits[i][0][1] for i in pos], duration)


def follow(lines, pos, times, duration):
    """Shift LRC times to this recording, given the true start `times` of the lines at `pos`."""
    shift = np.array([t - lines[i]["start"] for i, t in zip(pos, times)])
    pos = np.array(pos)
    out = []
    for i, l in enumerate(lines):
        near = np.argsort(np.abs(pos - i), kind="stable")[:7]
        d = float(np.median(shift[near]))
        out.append((max(0.0, l["start"] + d), min(duration, l["end"] + d)))
    return out


def _between(lines, hits, sure, duration):
    """Without line times: lines that were heard clearly fence in the ones between them."""
    out = [None] * len(lines)
    for i in sure:
        ts = [t for _, t in hits[i]]
        if max(ts) - min(ts) < 15:
            out[i] = (min(ts) - 1, max(ts) + 1.5)
    for i in range(len(lines)):
        if out[i] is None or i not in sure:
            before = next((out[j][1] - 1.5 for j in range(i - 1, -1, -1) if j in sure and out[j]), 0.0)
            after = next((out[j][0] + 1 for j in range(i + 1, len(lines)) if j in sure and out[j]), duration)
            out[i] = (before, max(after, before))
    return out
