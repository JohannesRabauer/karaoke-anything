"""The notes that people learn from."""
import numpy as np

import notes

RATE = 44100


def struck(times, tone, seconds=8, loud=.5):
    x, t = np.zeros(seconds * RATE, np.float32), np.arange(RATE // 5) / RATE
    for at in times:
        i = int(at * RATE)
        x[i:i + len(t)] += loud * np.exp(-t * 25) * (np.sin(2 * np.pi * tone * t) + .3 * np.random.default_rng(1).normal(size=len(t)))
    return x


def test_drum_hits_are_found_in_time():
    kick, snare, hat = np.arange(.5, 7.5, 1), np.arange(1, 7.5, 1), np.arange(.5, 7.5, .25)
    quiet = np.zeros(8 * RATE, np.float32)
    got = notes.drums({"kick": struck(kick, 60), "snare": struck(snare, 200), "toms": quiet, "hh": struck(hat, 7000, loud=.2),
                       "ride": struck(hat, 7000, loud=.1), "crash": quiet})
    assert list(got) == list(notes.DRUMS) and got["toms"] == []
    for name, times in (("kick", kick), ("snare", snare), ("cymbals", hat)):      # a hit in both hi-hat and ride is one
        assert len(got[name]) == len(times) and np.abs(np.array([t for t, *_ in got[name]]) - times).max() <= .03
        assert all(.3 <= v <= 1 for _, v, *_ in got[name])
    assert {name for *_, name in got["cymbals"]} == {"hh"}      # the louder one
    assert notes.hits(quiet) == [] and notes.hits(quiet[:100]) == []


def test_toms_have_a_pitch():
    high, low = np.arange(.5, 7.5, 2), np.arange(1.5, 7.5, 2)
    got = notes.drums({"toms": struck(high, 180) + struck(low, 90)})["toms"]
    assert [round(hz, -1) for *_, hz in got] == [180, 90] * 3 + [180]


def pressed(*parts):
    """What the note model would say: [(seconds, MIDI notes)]."""
    rows = []
    for seconds, keys in parts:
        row = np.zeros((int(seconds * notes.FPS), 88))
        row[:, [k - notes.LOW for k in keys]] = .9
        rows.append(row)
    return np.concatenate(rows)


def test_chords_need_the_bass():
    upper = pressed((2, [57, 60, 64]), (2, [60, 64, 67]), (2, [64, 67]), (2, []))
    bass = pressed((2, [33]), (2, [36]), (2, [40]), (2, []))
    got = notes.chords(upper, bass)
    assert [name for *_, name in got] == ["Am", "C", "Em"]      # an E minor without its B, and then silence
    assert all(abs(a - b) < .4 for (a, *_), b in zip(got, (0, 2, 4))) and abs(got[-1][1] - 6) < .5
    assert notes.chords(upper[:10], bass[:10]) == []


def test_a_melody_has_one_note_at_a_time():
    got = notes.melody(pressed((1, [60]), (.03, []), (1, [60]), (.5, []), (1, [64]), (.04, [70])))
    assert [n for *_, n in got] == [60, 64]
    assert abs(got[0][1] - 2.03) < .05 and abs(got[1][0] - 2.53) < .05
    voice = np.ones(int(5 * notes.RATE), np.float32) * .1
    voice[:2 * notes.RATE] = 1e-4      # only the last note is really sung
    assert [n for *_, n in notes.melody(pressed((1, [60]), (1, []), (2, [64])), voice)] == [64]
    octave = pressed((3, [60]), (1, [60, 72]), (3, [60]))
    octave[:, 72 - notes.LOW] *= 1.1
    assert {n for *_, n in notes.melody(octave)} == {60}
    assert notes.melody(pressed((1, []))) == []
