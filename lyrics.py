"""Find lyrics for a video on LRCLIB and check them against what is actually sung."""
import difflib
import re
import unicodedata
from concurrent.futures import ThreadPoolExecutor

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
        for _ in range(2):
            try:
                r = requests.get(API, params=q, headers=HEADERS, timeout=20)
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


def match(lines, heard):
    """Compare lyric lines with transcribed words [(word, start, end)].

    Returns (similarity 0..1, per-line list of (lyric word position, heard time)).
    """
    lw, owner = [], []
    for i, l in enumerate(lines):
        for k, w in enumerate(norm(l["text"])):
            lw.append(w)
            owner.append((i, k))
    hw, ht = [], []
    for w, s, _ in heard:
        for n in norm(w):
            hw.append(n)
            ht.append(s)
    if not lw or not hw:
        return 0.0, [[] for _ in lines]
    hits = [[] for _ in lines]
    total = 0
    for a, b, n in difflib.SequenceMatcher(None, lw, hw, autojunk=False).get_matching_blocks():
        total += n
        for j in range(n):
            i, k = owner[a + j]
            hits[i].append((k, ht[b + j]))
    return 2 * total / (len(lw) + len(hw)), hits


def pick(cands, heard, duration, artist="", track=""):
    """Best lyrics for this recording, judged mainly by what the singer was heard to sing."""
    best = None
    want = set(norm(artist + " " + track))
    for c in cands:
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
