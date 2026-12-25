import sys
from pathlib import Path

import numpy as np
import pytest

sys.path.insert(0, str(Path(__file__).parent.parent))
import align
import lyrics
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
