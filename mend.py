"""Puts right where published lyrics and the recording at hand differ.

A video may have an intro, one more chorus, or a verse less than the album version the lyrics were written for.
Wherever the words shown and the words heard disagree, every explanation is scored against the sound: the published
words, the words heard, a published part that is sung again, or no words at all. The published words win a close call.
"""
import statistics

import align
import lyrics

NEAR = 1.0        # seconds a word may be off and still count as the same
# Next to no words at all, a letter that is really sung costs about 1.2 points, and a wrong one about 4. So every
# letter is given this many points, and words that belong there beat silence while wrong ones don't.
LETTER = 2.7
OURS = 0.8        # more per letter for the published words, which win a close call
ROOM = 2.0        # and more still where the recording leaves just the time these lines take
LEAST = 6.0       # points a change has to win by, so that a word or two never change anything


def _said(words):
    return [(n, s) for w, s in words for n in lyrics.norm(w)]


def _agrees(words, others):
    """Share of the words that are also in `others` at about the same time."""
    words = _said(words)
    return sum(any(abs(s - t) < NEAR for t in others.get(n, ())) for n, s in words) / max(1, len(words))


def _when(words):
    out = {}
    for n, s in _said(words):
        out.setdefault(n, []).append(s)
    return out


def alike(timed, words):
    """How well the lines and all heard words cover each other, 0 to 1. Too much text costs as well as too little."""
    shown, said = [(w["t"], w["s"]) for l in timed for w in l["words"]], [(w[0], w[1]) for w in words]
    return (_agrees(shown, _when(said)) + _agrees(said, _when(shown))) / 2


def passages(timed, heard):
    """Where the two disagree: [(start, end, published lines, heard lines)], each a list of positions."""
    pub = [[(w["t"], w["s"]) for w in l["words"]] for l in timed]
    ear = [[(w[0], w[1]) for w in l["words"]] for l in heard]
    in_pub, in_ear = _when([w for l in pub for w in l]), _when([w for l in ear for w in l])
    marks = [(l["start"], l["end"], 0, i, _agrees(ws, in_ear) >= .5) for i, (l, ws) in enumerate(zip(timed, pub))]
    marks += [(l["start"], l["end"], 1, i, _agrees(ws, in_pub) >= .5) for i, (l, ws) in enumerate(zip(heard, ear))]
    out, now = [], None
    for start, end, kind, i, same in sorted(marks):
        if same:
            if now and start >= now[1] - .3:      # both are sure again
                now = None
            continue
        if now is None or start - now[1] > 8:
            now = [start, end, [], []]
            out.append(now)
        now[1] = max(now[1], end)
        now[2 + kind].append(i)
    return [tuple(p) for p in out]


def sung_again(lines, words):
    """The published lines that a heard passage repeats, or None."""
    want = [n for w in words for n in lyrics.norm(w)]
    if len(want) < 4:
        return None
    each, best = [lyrics.norm(l) for l in lines], (0.6, None)
    for i in range(len(lines)):
        have = []
        for j in range(i, len(lines)):
            have += each[j]
            if len(have) > 1.6 * len(want):
                break
            if len(have) >= .6 * len(want):
                like = 2 * len(lyrics._pair(want, have)) / (len(want) + len(have))
                if like > best[0]:
                    best = (like, lines[i:j + 1])
    return best[1]


def _letter(timed, heard, logp, lang):
    """Points for a letter in this song. Where even the words that were clearly heard suit the sound badly, say in a
    loud choir, all words get more, or else the whole song would fall silent."""
    ears = _when([(w[0], w[1]) for l in heard for w in l["words"]])
    costs = []
    for l in timed:
        n = align.letters([l["text"]], lang)
        if n >= 8 and _agrees([(w["t"], w["s"]) for w in l["words"]], ears) >= .7:
            sound = _cut(logp, l["start"], l["end"])[0]
            costs.append((align.suits(sound, [], lang) - align.suits(sound, [l["text"]], lang)) / n)
    return min(4.5, max(LETTER, statistics.median(costs) + 1.5)) if len(costs) >= 4 else LETTER


def _cut(logp, start, end, more=0.3):
    a = max(0, int((start - more) / align.FRAME))
    return logp[a:max(a + 1, int((end + more) / align.FRAME))], a * align.FRAME


def _has_room(timed, pub, starts, sure, duration):
    """Whether the lines `pub` take as long here as in the published version, so that they are not from another one.

    Quiet choirs are hard to hear, but they still take their time. A verse that is missing in this recording doesn't."""
    shift = lambda i: timed[i]["start"] - starts[timed[i]["n"]]
    before, after = [i for i in sure if i < pub[0]][-3:], [i for i in sure if i > pub[-1]][:3]
    shifts = [statistics.median(map(shift, side)) for side in (before, after) if side]
    if not shifts or max(shifts) - min(shifts) > 1.5:
        return False
    return starts[timed[pub[0]]["n"]] + shifts[0] > -1 and starts[timed[pub[-1]]["n"]] + shifts[-1] < duration - 2


def mend(timed, heard, logp, lang, starts=None):
    """New lines [{text, start, end, by}] for this recording, and how many passages changed.

    timed   the published lyrics as they were placed in the recording, `n` being their position in the original
    heard   the transcript as lines, each with its words
    starts  when each original line begins in the published version, if known
    """
    texts, each = [l["text"] for l in timed], _letter(timed, heard, logp, lang)
    gone, new, changed = set(), [], 0
    found = passages(timed, heard)
    doubted = {i for p in found for i in p[2]}
    sure = [i for i in range(len(timed)) if i not in doubted]
    for start, end, pub, ear in found:
        sound, at = _cut(logp, start, end)
        points = lambda lines, more=0: align.suits(sound, lines, lang) + (each + more) * align.letters(lines, lang)
        shown, said = [texts[i] for i in pub], [heard[i] for i in ear]
        ways = {"none": [], "ear": [l["text"] for l in said], "again": said and sung_again(texts, [w[0] for l in said for w in l["words"]]) or []}
        score = {k: points(v) for k, v in ways.items() if v or k == "none"}
        if "again" in score:      # the published spelling is the better one
            score["again"] += OURS * align.letters(ways["again"], lang)
        best = max(score, key=score.get)
        room = pub and starts and _has_room(timed, pub, starts, sure, len(logp) * align.FRAME)
        if ways[best] == shown or score[best] - points(shown, OURS + (ROOM if room else 0)) < LEAST:
            continue
        changed += 1
        gone.update(pub)
        if best == "ear":
            new += [{"text": l["text"], "start": l["start"], "end": l["end"], "by": "ear"} for l in said]
        elif best == "again":
            new += [{"text": l["text"], "start": l["start"], "end": l["end"], "by": "again"}
                    for l in align.align(sound, ways[best], lang, lead=-at)]
    keep = [{"text": l["text"], "start": l["start"], "end": l["end"], "by": "published"} for i, l in enumerate(timed) if i not in gone]
    return sorted(keep + new, key=lambda l: l["start"]), changed
