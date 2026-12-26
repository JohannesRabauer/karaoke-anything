"""Finds the beats of a song, so that the crowd can wave to them. After Ellis, "Beat Tracking by Dynamic Programming"."""
import numpy as np

SR = 16000
HOP = 160
FPS = SR / HOP


def attacks(wav16k):
    """How strongly new sounds begin, 100 times a second."""
    n = 512
    x = np.pad(wav16k, (n // 2, n))
    frames = np.lib.stride_tricks.sliding_window_view(x, n)[::HOP]
    edges = np.unique(np.geomspace(1, n // 2, 32).astype(int))
    window, bands = np.hanning(n).astype(np.float32), []
    for part in np.array_split(frames, max(1, len(frames) // 2000)):      # piece by piece, to stay small in memory
        bands.append(np.add.reduceat(np.abs(np.fft.rfft(part * window)), edges[:-1], axis=1))
    level = np.log1p(np.concatenate(bands) * 10)
    rise = np.maximum(0, level[2:] - level[:-2]).mean(1)
    rise = np.concatenate([[0], rise, [0]])
    slow = np.convolve(rise, np.ones(100) / 100, "same")
    rise = np.convolve(np.maximum(0, rise - slow), np.hanning(7) / np.hanning(7).sum(), "same")
    return rise / (rise.std() + 1e-9)


def tempo(rise):
    """Frames from beat to beat. Among the periods that fit, those near 115 beats a minute are preferred."""
    lags = np.arange(int(FPS * 60 / 200), int(FPS * 60 / 55))
    size = 2 ** int(np.ceil(np.log2(2 * len(rise))))
    same = np.fft.irfft(np.abs(np.fft.rfft(rise - rise.mean(), size)) ** 2)
    fit = same[lags] + .5 * np.maximum(same[2 * lags - 1], np.maximum(same[2 * lags], same[2 * lags + 1]))
    return int(lags[np.argmax(fit * np.exp(-.5 * (np.log2(60 * FPS / lags / 115) / .8) ** 2))])


def find(wav16k):
    """The times of all beats in seconds, or an empty list when there is no clear rhythm."""
    if len(wav16k) < 8 * SR or np.abs(wav16k).max() < 1e-3:
        return []
    rise = attacks(wav16k)
    period = tempo(rise)
    back = np.arange(-2 * period, -period // 2 + 1)
    cost = -100 * np.log(-back / period) ** 2
    score, before = rise.copy(), np.full(len(rise), -1)
    for i in range(2 * period, len(rise)):
        options = score[i + back] + cost
        k = int(np.argmax(options))
        score[i], before[i] = rise[i] + options[k], i + back[k]
    i = len(score) - period + int(np.argmax(score[-period:]))
    path = []
    while i >= 0:
        path.append(i)
        i = before[i]
    path = np.array(path[::-1])
    loud = np.flatnonzero(rise > .5)      # no beats in the silence before and after the music
    path = path[(path >= loud[0] - 5) & (path <= loud[-1] + 5)] if len(loud) else path[:0]
    return [round(float(p) / FPS, 2) for p in path]
