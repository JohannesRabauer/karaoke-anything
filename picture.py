"""Finds out where a video shows nothing but one still picture, so that the show can take over there."""
import subprocess

import numpy as np

W, H, FPS = 64, 36, 2
LONG = 20.0      # seconds a picture has to stand still; slideshows change faster and stay as they are
BRIEF = 6.0      # a change shorter than this, say a fade to the next picture, does not bring the video back


def look(video):
    """Small grey pictures of a video, two for every second."""
    r = subprocess.run(["ffmpeg", "-v", "error", "-nostdin", "-threads", "2", "-i", str(video), "-an",
                        "-vf", f"fps={FPS},scale={W}:{H}:flags=area,format=gray", "-f", "rawvideo", "-"], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.uint8).reshape(-1, H, W)


def still(frames):
    """[[start, end]] in seconds of the parts in which the picture does not change."""
    spans, begin = [], 0
    for i in range(1, len(frames) + 1):
        # Compared with the first picture of the part and not the last one, so that slow movements add up.
        if i < len(frames) and not _changed(frames[begin], frames[i]):
            continue
        if (i - begin) / FPS >= LONG:
            a, b = begin / FPS, i / FPS
            if spans and a - spans[-1][1] <= BRIEF:
                spans[-1][1] = b
            else:
                spans.append([a, b])
        begin = i
    # A short fade at either end is part of the still picture.
    if spans and spans[0][0] <= BRIEF:
        spans[0][0] = 0.0
    if spans and len(frames) / FPS - spans[-1][1] <= BRIEF:
        spans[-1][1] = len(frames) / FPS + BRIEF
    return spans


def _changed(a, b):
    return (np.abs(a.astype(np.int16) - b) > 10).mean() > .01
