import sys
from pathlib import Path

import numpy as np
import pytest

sys.path.insert(0, str(Path(__file__).parent.parent))
import align
import beats
import lyrics
import mend
import picture
from turns import Turns
import pipeline


@pytest.mark.parametrize("name, song", [
    ("NENA | 99 Luftballons [1983] [Offizielles HD Musikvideo]", ("NENA", "99 Luftballons")),
    ("Die Toten Hosen // „Tage wie diese\" [Offizielles Musikvideo]", ("Die Toten Hosen", "Tage wie diese")),
    ("Alphaville - Forever Young ~Official Video", ("Alphaville", "Forever Young")),
    ("Bohemian Rhapsody", ("", "Bohemian Rhapsody"))])
def test_guess_song_from_name(name, song):
    assert lyrics.guess_song({"title": name}) == song


def test_tags_win_over_the_name():
    assert lyrics.guess_song({"title": "track 7", "artist": "Queen", "track": "Innuendo"}) == ("Queen", "Innuendo")


@pytest.fixture(scope="module")
def clips(tmp_path_factory):
    pipeline.prepare_tools()
    d = tmp_path_factory.mktemp("clips")
    tone, bars = ("-f", "lavfi", "-i", "sine=d=2"), ("-f", "lavfi", "-i", "testsrc=d=2:s=322x240:r=25")
    pipeline.ffmpeg(*tone, "-metadata", "title=Song", "-metadata", "artist=Singer", d / "a.mp3")
    pipeline.ffmpeg(*bars, "-itsoffset", "0.5", *tone, "-c:v", "libx264", "-pix_fmt", "yuv420p", d / "b.mp4")
    pipeline.ffmpeg(*bars, *tone, "-c:v", "libvpx-vp9", "-cpu-used", "8", "-deadline", "realtime", d / "c.webm")
    pipeline.ffmpeg(*bars, d / "silent.mp4")
    (d / "list.mp4").write_text("#EXTM3U\n#EXTINF:5,\nhttp://127.0.0.1:9/x.ts\n#EXT-X-ENDLIST\n")
    (d / "text.mp3").write_text("hello")
    return d


def test_describe_reads_tags_and_names(clips):
    m = pipeline.describe(clips / "a.mp3", "x.mp3")
    assert (m["artist"], m["track"], round(m["duration"])) == ("Singer", "Song", 2)
    m = pipeline.describe(clips / "b.mp4", "01 - Some_Band - 99 Reasons.mp4")
    assert (m["artist"], m["track"]) == ("Some Band", "99 Reasons")


@pytest.mark.parametrize("name", ["silent.mp4", "list.mp4", "text.mp3"])
def test_files_without_music_are_refused(clips, name):
    with pytest.raises(pipeline.Problem):
        pipeline.describe(clips / name, name)


@pytest.mark.parametrize("name", ["b.mp4", "c.webm"])
def test_pictures_play_in_browsers(clips, name, tmp_path):
    pipeline.get_picture(clips / name, pipeline.probe(clips / name), tmp_path)
    r = pipeline.subprocess.run(["ffmpeg", "-i", str(tmp_path / "video.mp4")], capture_output=True, text=True)
    assert "h264" in r.stderr and "yuv420p" in r.stderr and (tmp_path / "cover.jpg").stat().st_size > 500


def test_parse_lrc():
    lines = lyrics.parse("[ar:Somebody]\n[00:02.50]first line\n[00:05.00]\n[00:09.00][00:20.00]again\nLyrics by: Me")
    assert [(l["text"], l["start"], l["end"]) for l in lines] == [("first line", 2.5, 5.0), ("again", 9.0, 20.0), ("again", 20.0, 26.0)]


def test_beats_of_a_drum():
    rng, wav = np.random.default_rng(1), np.zeros(20 * 16000, np.float32)
    for i in range(38):      # 120 a minute, starting after one second
        at = int((1 + i * .5) * 16000)
        wav[at:at + 1600] += rng.standard_normal(1600) * np.exp(-np.arange(1600) / 300) * .3
    found = np.array(beats.find(wav))
    assert len(found) >= 36 and np.abs((found - 1 + .25) % .5 - .25).max() < .03
    assert beats.find(np.zeros(20 * 16000, np.float32)) == [] == beats.find(wav[:1000])


def said(text, start=0.0):
    return [(w, start + i * .5, start + i * .5 + .4) for i, w in enumerate(text.split())]


def test_a_repeated_chorus_does_not_hide_the_right_lyrics():
    chorus = "sing it loud sing it long sing it all night"
    right = [{"text": t} for t in ("morning comes too early", chorus, "coffee never helps me", chorus, "evening is my friend", chorus)]
    remix = [{"text": t} for t in (chorus, chorus, chorus, "hands up")]
    heard = said("morning comes so early") + said(chorus, 10) + said("coffee never help me", 20) + said(chorus, 30) \
        + said("evening is my friend", 40) + said(chorus, 50)
    assert lyrics.match(right, heard)[0] > .9 > lyrics.match(remix, heard)[0]
    assert [h[0][1] for h in lyrics.match(right, heard)[1]] == [0, 10, 20, 30, 40, 50]


def test_words_are_only_trusted_where_their_line_is():
    lines, heard = [{"text": "I want to dance, now"}, {"text": "you know"}], said("I want to dance now", 8) + said("you know", 11)
    assert lyrics.word_times(lines, heard)[0][3] == (9.5, 9.9)
    assert lyrics.word_times(lines, heard, [(30, 33), (33, 35)]) == [[None] * 5, [None] * 2]


def test_waiting_when_the_lyrics_site_is_busy(monkeypatch):
    class Reply:
        def __init__(self, code): self.status_code, self.headers = code, {"Retry-After": "1"}
        def raise_for_status(self): pass
        def json(self): return [{"id": 1, "artistName": "A", "trackName": "B", "plainLyrics": "la la la"}]
    asked, slept = [], []
    monkeypatch.setattr(lyrics.requests, "get", lambda *a, **k: asked.append(1) or Reply(429 if len(asked) < 4 else 200))
    monkeypatch.setattr(lyrics.time, "sleep", slept.append)
    assert len(lyrics.search("A", "B")) == 1 and slept


def test_follow_handles_an_extra_scene():
    lines = [{"text": "x", "start": 10.0 * i, "end": 10.0 * i + 5} for i in range(20)]
    times = [l["start"] + (8 if i < 10 else 30) for i, l in enumerate(lines)]
    got = lyrics.follow(lines, list(range(20)), times, 999)
    assert got[0][0] == 8 and got[-1][0] == lines[-1]["start"] + 30


def sung(lines, lang, gap=100):
    """Fake acoustic scores in which every letter is heard clearly at a known frame."""
    logp, want, t = np.full((4000, 28), -9.0), [], 200
    logp[:, 0] = -0.05
    for line in lines:
        for word in line.split():
            want.append(t)
            for _, c in align.spell(word, lang):
                logp[t], logp[t, align.LETTERS[c]] = -9.0, -0.05
                t += 4
            t += 30
        t += gap
    return logp, want


def test_align_finds_every_word():
    lines = ["Hello world", "guten Tag 99 schöne Grüße"]
    logp, want = sung(lines, "de")
    got = align.align(logp, lines, "de")
    assert [round(w["s"] / align.FRAME) for l in got for w in l["words"]] == want


def test_misleading_hints_are_dropped():
    lines = ["one two three four", "five six seven eight"]
    logp, want = sung(lines, "en")
    got = align.align_checked(logp, lines, "en", [(60, 65), (70, 75)], np.ones(4000))
    assert round(got[0]["start"] / align.FRAME) == want[0]


@pytest.mark.parametrize("frames, first, last", [(1099, 100, 1098), (150, 100, 149), (100, 99, 99), (99, 98, 98)])
def test_a_song_may_end_just_after_a_chunk_begins(frames, first, last):
    want = max(1, frames - 99)
    e = align._cut(np.arange(frames)[:, None], 100, want)
    assert (len(e), e[0, 0], e[-1, 0]) == (want, first, last)


def test_too_much_text_is_refused():
    with pytest.raises(ValueError):
        align.align(np.zeros((50, 28)), ["far too many words for one second of sound"] * 5)


def test_everybody_gets_a_turn():
    q = Turns()
    for id, singer in (("a1", "Anna"), ("a2", "Anna"), ("a3", "anna"), ("b1", "Ben"), ("c1", "")):
        q.add(id, singer, "phone " + id)
    assert [s["id"] for s in q.songs] == ["a1", "b1", "c1", "a2", "a3"]
    q.vote("c1", "x"), q.vote("a3", "x")      # votes move a song within its round only
    assert [s["id"] for s in q.songs] == ["c1", "a1", "b1", "a2", "a3"]
    q.put_first("a3")
    assert [q.take(lambda id: id != "c1")["id"] for _ in range(3)] == ["a3", "a1", "b1"]
    q.add("b2", "Ben", "x"), q.add("d1", "Dana", "x")      # somebody new doesn't have to wait behind second songs
    assert [s["id"] for s in q.songs] == ["c1", "d1", "a2", "b2"]
    assert q.take(lambda id: False) is None and len(q.songs) == 4


def test_tapped_lines():
    texts = ["Hello world", "hello again", "bright new day"]
    logp, want = sung(texts, "en")
    right = align.align(logp, texts, "en")
    wrong = [{**l, "start": l["start"] + 5, "end": l["end"] + 5} if i == 1 else l for i, l in enumerate(right)]
    tap = lambda i, by: [{"text": l["text"], "start": l["start"] + (by if k == i else 0), "end": l["end"], "tapped": k == i} for k, l in enumerate(right)]
    got = align.tapped(logp, tap(1, .2), "en", np.ones(4000), wrong)
    assert [w["s"] for l in got for w in l["words"]] == [w["s"] for l in right for w in l["words"]]      # the sound corrects the finger
    silent = np.full((4000, 28), -9.0)
    got = align.tapped(silent, tap(1, .2), "en", np.ones(4000), right)
    assert got[1]["start"] == round(right[1]["start"] + .2, 3) and got[1]["by_hand"] and got[1]["end"] <= got[2]["start"]
    assert got[0]["words"] == right[0]["words"]
    late = align.tapped(silent, tap(1, right[2]["start"] - right[1]["start"] + 1), "en", np.ones(4000), right)
    assert [l["start"] for l in late] == sorted(l["start"] for l in late)


def test_a_sliver_at_the_end_does_not_cost_the_song():
    class Whisper:
        def find_alignment(self, tokenizer, tokens, sound, frames):
            if frames < 2:
                raise IndexError("boolean index did not match indexed array")
            return [["word"] for _ in tokens]
    w = pipeline.forgiving(Whisper())
    assert w.find_alignment(None, [[1], [2]], None, 3000) == [["word"], ["word"]]
    assert w.find_alignment(None, [[1], [2]], None, 1) == [[], []]
    assert pipeline.heard_lines([{"logprob": -.2, "silent": 0, "words": []}]) == []


def recording(lines, seconds, lang="en"):
    """Emissions of a clear singer, and what was heard: [(text, start)], ten letters a second."""
    logp = np.full((int(seconds / align.FRAME), len(align.LETTERS)), -9.0, np.float32)
    logp[:, 0] = -0.02
    heard = []
    for text, start in lines:
        t, words = start, []
        for w in text.split():
            begin = t
            for _, c in align.spell(w, lang):
                i = int(t / align.FRAME)
                logp[i, 0], logp[i, align.LETTERS[c]] = -4, -0.1
                t += .1
            words.append((w, begin, t))
            t += .1
        heard.append({"text": text, "start": start, "end": t, "words": words})
    return logp, heard


VERSES = ["the morning train is leaving town", "my little dog is barking loud", "we sing along the river side", "nobody knows the way back home",
          "a yellow bird is on the roof", "the kettle whistles in the dark", "come dance with me until the dawn", "our boat is made of paper bags"]


def mended(published, performed, starts=None):
    logp, heard = recording(performed, performed[-1][1] + 8)
    timed = align.align(logp, published)
    return [l["text"] for l in mend.mend(timed, heard, logp, "en", starts)[0]]


def test_lyrics_that_fit_stay_as_they_are():
    assert mended(VERSES, [(v, 5.0 * i + 1) for i, v in enumerate(VERSES)]) == VERSES


def test_a_verse_the_published_lyrics_lack_is_added():
    assert mended(VERSES[:3] + VERSES[5:], [(v, 5.0 * i + 1) for i, v in enumerate(VERSES)]) == VERSES


def test_a_verse_that_is_not_sung_here_is_taken_out():
    here = VERSES[:3] + VERSES[5:]
    published = [5.0 * i + 1 for i in range(len(VERSES))]
    assert mended(VERSES, [(v, 5.0 * i + 1) for i, v in enumerate(here)], published) == here


def test_a_chorus_sung_once_more_keeps_the_published_spelling():
    logp, heard = recording([(v, 5.0 * i + 1) for i, v in enumerate(VERSES + VERSES[2:4])], 60)
    heard[-1]["text"] = "nobody nose the way back home"
    heard[-1]["words"][1] = ("nose", *heard[-1]["words"][1][1:])
    lines, changed = mend.mend(align.align(logp, VERSES), heard, logp, "en")
    assert [l["text"] for l in lines] == VERSES + VERSES[2:4] and changed == 1


def test_a_quiet_choir_stays_if_its_time_is_there():
    everything = [(v, 5.0 * i + 1) for i, v in enumerate(VERSES)]
    logp, heard = recording(everything, 45)
    logp[int(15.5 / align.FRAME):int(25.5 / align.FRAME)] = np.log(1 / 29)      # sound that nobody can make out
    lines = mend.mend(align.align(logp, VERSES), heard[:3] + heard[5:], logp, "en", [s for _, s in everything])[0]
    assert [l["text"] for l in lines] == VERSES


def scenes(*parts):
    """Grey frames: a number of seconds each, still or moving."""
    noise, out = np.random.default_rng(1), []
    for seconds, moves in parts:
        one = noise.integers(0, 255, (picture.H, picture.W), np.uint8)
        out += [noise.integers(0, 255, one.shape, np.uint8) if moves else one for _ in range(int(seconds * picture.FPS))]
    return np.array(out)


@pytest.mark.parametrize("parts, spans", [
    ([(60, False)], [[0, 66]]),                                  # the cover for the whole song
    ([(60, True)], []),
    ([(2, True), (58, False)], [[0, 66]]),                       # faded in
    ([(8, False)] * 8, []),                                      # a slideshow
    ([(30, True), (40, False), (30, True)], [[30, 70]]),         # stands still in the middle
])
def test_still_pictures(parts, spans):
    assert picture.still(scenes(*parts)) == spans


def test_a_video_of_one_picture_is_recognised(clips, tmp_path):
    pipeline.ffmpeg("-f", "lavfi", "-i", "color=c=teal:s=320x180:r=25:d=30", tmp_path / "small.mp4")
    pipeline.find_still(tmp_path)
    assert __import__("json").loads((tmp_path / "still.json").read_text("utf8")) == [[0, 36]]


def test_songs_are_prepared_in_another_program(tmp_path, monkeypatch):
    import work
    monkeypatch.setattr(work, "_work", _pretend)
    helper, stages = work.Helper(), []
    helper.prepare("good", stages.append)
    first = helper.program.pid
    with pytest.raises(pipeline.Problem, match="no music"):
        helper.prepare("silent", stages.append)
    with pytest.raises(RuntimeError, match="broken"):
        helper.prepare("broken", stages.append)
    assert stages == ["read", None] and helper.program.pid == first      # one program for all songs that are waiting
    with pytest.raises(pipeline.Problem, match="has stopped"):
        helper.prepare("crash", stages.append)
    helper.prepare("good", stages.append)      # a new one after a crash
    program = helper.program
    helper.close()
    assert not program.is_alive() and program.exitcode == 0


def _pretend(line):
    import os
    import work

    def process(vid, report):
        if vid == "silent":
            raise pipeline.Problem("no music")
        if vid == "broken":
            raise ValueError("broken")
        if vid == "crash":
            os._exit(3)
        report("read")
        report(None)
    pipeline.process = process
    work._work(line)


def test_server_never_loads_the_ai():
    import subprocess
    code = "import app, sys; print([m for m in ('torch', 'torchaudio', 'faster_whisper', 'audio_separator') if m in sys.modules])"
    r = subprocess.run([sys.executable, "-c", code], cwd=Path(__file__).parent.parent, capture_output=True, text=True, check=True)
    assert r.stdout.strip() == "[]"
