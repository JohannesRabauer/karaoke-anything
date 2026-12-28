"""Music file in, karaoke song out."""
import gc
import json
import logging
import os
import re
import shutil
import subprocess
import threading
import time
from pathlib import Path

import numpy as np

import align
import beats
import lyrics
import mend
import picture

HOME = Path(os.environ.get("KARAOKE_HOME", Path.home() / ".karaoke"))
SONGS, MODELS = HOME / "songs", HOME / "models"
SEPARATOR = os.environ.get("KARAOKE_SEPARATOR", "model_bs_roformer_ep_317_sdr_12.9755.ckpt")
WHISPER = os.environ.get("KARAOKE_WHISPER", "large-v3")
MAX_MINUTES = 15
MAX_BYTES = 3 * 1024 ** 3
FITS = -2.5     # letter score above which untested lyrics are believed to belong to a recording
KEYS = 6        # semitones a song can be moved up or down
TIMING = 3      # goes up when lyrics are chosen or timed better, so that older songs are timed again
log = logging.getLogger("karaoke")


def prepare_tools():
    """Make ffmpeg available, from the Python environment if need be."""
    if not shutil.which("ffmpeg"):
        import imageio_ffmpeg
        own = HOME / "bin" / ("ffmpeg.exe" if os.name == "nt" else "ffmpeg")
        if not own.exists():
            own.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(imageio_ffmpeg.get_ffmpeg_exe(), own)
        os.environ["PATH"] = os.environ.get("PATH", "") + os.pathsep + str(own.parent)


class Problem(Exception):
    """An error with a message meant for the person using the app."""


# Containers with sound or a picture in them. Playlists and streaming manifests are not files to sing to.
KINDS = {".mp3", ".m4a", ".aac", ".flac", ".wav", ".ogg", ".opus", ".wma", ".aif", ".aiff",
         ".mp4", ".m4v", ".mov", ".mkv", ".webm", ".avi", ".wmv", ".mpg", ".mpeg"}
LOCAL = ("-protocol_whitelist", "file")      # a file must not make ffmpeg fetch anything


def probe(path):
    """What ffmpeg says about a file: duration, sound, picture and tags."""
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostdin", *LOCAL, "-i", str(path)], capture_output=True)
    s = r.stderr.decode("utf8", "replace")
    length = re.search(r"Duration: (\d+):(\d+):([\d.]+)", s)
    streams = re.findall(r"Stream #.*?: (Audio|Video): (.*)", s)
    pictures = [v for kind, v in streams if kind == "Video" and "attached pic" not in v]
    if re.search(r"Input #0, (hls|dash|concat)", s) or not length or all(kind != "Audio" for kind, _ in streams):
        raise Problem("There is no music in this file that can be read.")
    h, m, sec = length.groups()
    tags = {k.lower(): v.strip() for k, v in reversed(re.findall(r"(?im)^\s+(title|artist)\s*: (.+)$", s))}
    return {"duration": int(h) * 3600 + int(m) * 60 + float(sec), "picture": pictures[0] if pictures else None,
            "art": any("attached pic" in v for _, v in streams), "track": tags.get("title"), "artist": tags.get("artist")}


def describe(path, name):
    """The song's first meta data, from its tags or else its file name."""
    info = probe(path)
    if info["duration"] > MAX_MINUTES * 60:
        raise Problem(f"This file is longer than {MAX_MINUTES} minutes. Pick a single song.")
    title = re.sub(r"^\d{1,3}\s*[.-]\s+", "", Path(name).stem.replace("_", " ")).strip()      # "01 - Song"
    artist, track = lyrics.guess_song({"title": title, "track": info["track"], "artist": info["artist"]})
    return {"title": title, "artist": artist, "track": track, "duration": info["duration"], "video": None,
            "cover": False, "added": time.time()}


def get_picture(src, info, folder):
    """Stores the video in a form every browser plays, and a small picture for the songbook."""
    if info["picture"]:
        plays = re.match(r"h264.*?yuvj?420p\b", info["picture"])
        how = ["-c:v", "copy"] if plays else ["-c:v", "libx264", "-preset", "veryfast", "-crf", "21", "-pix_fmt", "yuv420p",
                                              "-vf", "scale=-2:'min(1080,trunc(ih/2)*2)'"]
        ffmpeg(*LOCAL, "-i", src, "-map", "0:V:0", "-an", *how, "-movflags", "+faststart", folder / "video.mp4")
        ffmpeg("-ss", info["duration"] * .3, "-i", folder / "video.mp4", "-frames:v", 1, "-vf", "scale=320:-2", folder / "cover.jpg")
    elif info["art"]:
        ffmpeg(*LOCAL, "-i", src, "-map", "0:v:0", "-frames:v", 1, "-vf", "scale=320:-2", folder / "cover.jpg")


def make_small(folder):
    """A light copy of the video for phones and tablets: 540 lines, and a full picture every second to jump to."""
    part = folder / "small.part.mp4"
    ffmpeg("-threads", 4, "-i", folder / "video.mp4", "-an", "-c:v", "libx264", "-preset", "veryfast", "-threads", 4, "-crf", 25,
           "-profile:v", "main", "-pix_fmt", "yuv420p", "-bf", 0, "-refs", 1, "-maxrate", "1500k", "-bufsize", "3000k",
           "-vf", "scale=-2:'min(540,trunc(ih/2)*2)',fps='min(30,source_fps)'", "-force_key_frames", "expr:gte(t,n_forced)",
           "-movflags", "+faststart", part)
    part.replace(folder / "small.mp4")


def settings(**change):
    """Choices of the person running the app. Looking up lyrics online is off until someone turns it on."""
    file = HOME / "settings.json"
    try:
        now = json.loads(file.read_text("utf8"))
    except (OSError, ValueError):
        now = {}
    now = {"online": False, **now, **change}
    if change:
        file.write_text(json.dumps(now), "utf8")
    return now


_memory = threading.Lock()


def memory(vid, forget=False, **change):
    """What is remembered about a song from one party to the next: how often it was sung, and in which key."""
    file = HOME / "memory.json"
    with _memory:
        try:
            all_ = json.loads(file.read_text("utf8"))
        except (OSError, ValueError):
            all_ = {}
        if forget:
            all_.pop(vid, None)
        elif change:
            all_[vid] = {**all_.get(vid, {}), **change}
        if forget or change:
            tmp = file.with_suffix(".tmp")
            tmp.write_text(json.dumps(all_), "utf8")
            tmp.replace(file)
        return all_.get(vid, {})


_keys = {"vocals": threading.Lock(), "instrumental": threading.Lock()}


def in_key(folder: Path, name, key):
    """The path of `name` (vocals or instrumental) moved by `key` semitones, at the same speed."""
    out = folder / f"{name}_{key:+d}.flac"
    with _keys[name]:
        if not out.exists():
            tmp = folder / f"{name}_key.tmp"
            keep = ":formant=preserved" if name == "vocals" else ""
            ffmpeg("-i", folder / f"{name}.flac", "-af", f"rubberband=pitchq=quality:pitch={2 ** (key / 12):.6f}{keep}",
                   "-sample_fmt", "s16", "-c:a", "flac", "-compression_level", 3, "-f", "flac", tmp)
            tmp.replace(out)
            # The two latest keys stay, so that a library of songs doesn't fill the disk.
            for old in sorted(folder.glob(f"{name}_[+-]*.flac"), key=lambda p: -p.stat().st_mtime)[2:]:
                try:
                    old.unlink()
                except OSError:      # still being played
                    pass
    return out


def ffmpeg(*args):
    r = subprocess.run(["ffmpeg", "-v", "error", "-nostdin", "-y", *map(str, args)], capture_output=True, text=True)
    if r.returncode:
        raise RuntimeError("ffmpeg: " + r.stderr[-400:])


def read16k(path):
    r = subprocess.run(["ffmpeg", "-v", "error", "-nostdin", "-i", str(path), "-ac", "1", "-ar", "16000", "-f", "f32le", "-"],
                       capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32)


def free_gpu():
    import torch
    gc.collect()
    if torch.cuda.is_available():
        torch.cuda.empty_cache()


def separate(wav: Path, folder: Path, model=None):
    """Split a stereo wav into vocals.wav and instrumental.wav."""
    import torch
    from audio_separator.separator import Separator
    MODELS.mkdir(parents=True, exist_ok=True)
    sep = Separator(log_level=logging.WARNING, model_file_dir=str(MODELS), output_dir=str(folder),
                    output_format="WAV", normalization_threshold=1.0, use_autocast=torch.cuda.is_available(),
                    # Two passes over every moment sound the same as the default four and take half the time.
                    mdxc_params={"segment_size": 256, "override_model_segment_size": False, "batch_size": 1,
                                 "overlap": 2, "pitch_shift": 0})
    sep.load_model(model or SEPARATOR)
    sep.separate(str(wav), {"Vocals": "vocals", "Instrumental": "instrumental", "Other": "instrumental"})
    del sep
    free_gpu()


def _load_whisper():
    import torch     # brings the CUDA libraries that CTranslate2 needs
    if os.name == "nt":
        lib = Path(torch.__file__).parent / "lib"
        os.add_dll_directory(str(lib))
        if str(lib) not in os.environ["PATH"]:
            os.environ["PATH"] = str(lib) + os.pathsep + os.environ["PATH"]
    from faster_whisper import WhisperModel
    if torch.cuda.is_available():
        return WhisperModel(WHISPER, device="cuda", compute_type="int8_float16")
    return WhisperModel("small", device="cpu", compute_type="int8")


def forgiving(model):
    """Whisper gives up on the whole song when a last piece of a few milliseconds gets no word times. Such a piece has no words."""
    find = model.find_alignment

    def find_alignment(tokenizer, text_tokens, *rest, **options):
        try:
            return find(tokenizer, text_tokens, *rest, **options)
        except IndexError as e:
            log.warning("a piece of the song got no word times: %s", e)
            return [[] for _ in text_tokens]

    model.find_alignment = find_alignment
    return model


def transcribe(vocals16k):
    """Returns (language, segments with word times) for isolated vocals."""
    model = forgiving(_load_whisper())
    # Songs often open without singing, so judge the language by the loudest 30 seconds of voice.
    n = 30 * 16000
    power = np.add.reduceat(vocals16k ** 2, np.arange(0, len(vocals16k), 16000))
    window = np.convolve(power, np.ones(30), "valid") if len(power) > 30 else [0]
    at = int(np.argmax(window)) * 16000
    language = model.detect_language(vocals16k[at:at + n])[0]
    # No voice activity filter: it is trained on speech and throws away singing.
    segs, _ = model.transcribe(vocals16k, language=language, word_timestamps=True, beam_size=5,
                               condition_on_previous_text=False)
    out = [{"start": s.start, "end": s.end, "text": s.text.strip(), "logprob": s.avg_logprob,
            "silent": s.no_speech_prob, "words": [(w.word.strip(), w.start, w.end) for w in s.words or []]} for s in segs]
    del model
    free_gpu()
    return language, out


def heard_lines(segs):
    """Turn a transcript into singable lines when no published lyrics exist."""
    lines = []
    for s in segs:
        if s["logprob"] < -1.0 or (s["silent"] > 0.6 and s["logprob"] < -0.5):
            continue
        cur = []
        for w in s["words"]:
            size = sum(len(x[0]) + 1 for x in cur)
            if cur and (w[1] - cur[-1][2] > 0.8 or size > 42 or (size > 18 and cur[-1][0][-1:] in ",.!?;")):
                lines.append(cur)
                cur = []
            cur.append(w)
        if cur:
            lines.append(cur)
    return [{"text": " ".join(w[0] for w in l), "start": l[0][1], "end": l[-1][2], "words": l} for l in lines]


def make_timing(folder: Path, chosen=None, again=False):
    """Choose lyrics and time them. `chosen` is a list of lines picked or typed by the user.
    With `again`, a song keeps its published lyrics when none can be found this time, say without a connection."""
    meta = json.loads((folder / "meta.json").read_text("utf8"))
    heard = json.loads((folder / "heard.json").read_text("utf8"))
    logp = np.load(folder / "emissions.npy").astype(np.float32)
    loud = np.load(folder / "loud.npy")
    words = [tuple(w) for s in heard["segments"] for w in s["words"]]
    dur, lang = meta["duration"], heard["language"]
    source, windows = {"kind": "lrclib"}, None
    if chosen:
        sim, hits = lyrics.match(chosen, words)
        lines, windows = chosen, lyrics.expected_times(chosen, hits, dur)
        source = {"kind": "user"}
    else:
        found = lyrics.search(meta["artist"], meta["track"]) if settings()["online"] else []
        best = found and lyrics.pick(found, words, dur, meta["artist"], meta["track"])
        if best and best["sim"] >= 0.35:
            lines = best["lines"]
            windows = lyrics.expected_times(lines, best["hits"], dur)
            source.update(id=best["id"], artist=best["artist"], track=best["track"], similarity=round(best["sim"], 2))
        else:
            guess = found and lyrics.by_title(found, dur, meta["artist"], meta["track"])
            if guess and align.fit(logp, [l["text"] for l in guess["lines"]], lang) > FITS:
                lines = guess["lines"]
                source.update(id=guess["id"], artist=guess["artist"], track=guess["track"], similarity=None)
            else:
                lines = heard_lines(heard["segments"])
                source = {"kind": "transcribed" if lines else "none"}
                windows = [(l["start"], l["end"]) for l in lines]
    try:      # without any lyrics the song still opens, so that some can be pasted in
        texts = [l["text"] for l in lines]
        spots = lambda: lyrics.word_times(lines, words, windows) if source["kind"] != "transcribed" else None
        agrees = lambda timed: lyrics.agreement(timed, words)
        timed = align.align_checked(logp, texts, lang, windows, loud, spots(), agrees)
        # Whisper hears line starts up to a second early. Now that the clear lines are timed properly,
        # use them to place the published line times more exactly and go again.
        clear = [l for l in timed if l["score"] > -2.5]
        if source["kind"] != "transcribed" and windows and lines[0]["start"] is not None and len(clear) >= 6:
            windows = lyrics.follow(lines, [l["n"] for l in clear], [l["start"] for l in clear], dur)
            timed = align.align_checked(logp, texts, lang, windows, loud, spots(), agrees)
        if source["kind"] == "lrclib":
            timed, source["mended"] = mended(timed, lines, heard, words, logp, loud, dur)
    except ValueError as e:
        raise Problem(str(e))
    if again and source["kind"] != "lrclib" and json.loads((folder / "lyrics.json").read_text("utf8"))["source"]["kind"] == "lrclib":
        return None
    return save_lyrics(folder, {"language": lang, "source": source, "timing": TIMING, "lines": timed})


def mended(timed, lines, heard, words, logp, loud, dur):
    """Adds what is sung here but missing in the published lyrics, and takes out what is not sung here."""
    lang, starts = heard["language"], [l["start"] for l in lines]
    new, changed = mend.mend(timed, heard_lines(heard["segments"]), logp, lang, starts if starts[0] is not None else None)
    if not changed or not new:
        return timed, 0
    windows = [(l["start"], min(dur, l["end"])) for l in new]
    better = align.align_checked(logp, [l["text"] for l in new], lang, windows, loud, lyrics.word_times(new, words, windows),
                                 lambda t: lyrics.agreement(t, words))
    if mend.alike(better, words) < mend.alike(timed, words) - .02:      # whatever went wrong, it did not help
        return timed, 0
    for l in better:
        if new[l["n"]]["by"] == "ear":
            l["by_ear"] = True
    return better, changed


def tap_timing(folder: Path, lines):
    """Times the lines anew whose start was tapped along with the song. The others stay where they are."""
    old = json.loads((folder / "lyrics.json").read_text("utf8"))
    logp, loud = np.load(folder / "emissions.npy").astype(np.float32), np.load(folder / "loud.npy")
    return save_lyrics(folder, {**old, "source": {"kind": "user"}, "lines": align.tapped(logp, lines, old["language"], loud, old["lines"])})


def save_lyrics(folder, result):
    tmp = folder / "lyrics.tmp"
    tmp.write_text(json.dumps(result, ensure_ascii=False), "utf8")
    tmp.replace(folder / "lyrics.json")
    return result


def find_beats(folder: Path, music):
    """The show dances to these. A song without them still works, so nothing here may stop it."""
    try:
        times = beats.find(read16k(music))
    except Exception as e:
        log.warning("no beats for %s: %s", folder.name, e)
        times = []
    (folder / "beats.json").write_text(json.dumps(times), "utf8")


def find_still(folder: Path):
    """Where the video is only a still picture. There the player shows one of the stages instead."""
    spans = picture.still(picture.look(folder / "small.mp4"))
    (folder / "still.json").write_text(json.dumps(spans), "utf8")


def outdated():
    """Songs whose lyrics were chosen and timed by an older version. Lyrics picked by hand are left alone."""
    for file in SONGS.glob("*/lyrics.json"):
        try:
            d = json.loads(file.read_text("utf8"))
        except (OSError, ValueError):
            continue
        ready = all((file.parent / n).exists() for n in ("heard.json", "emissions.npy", "loud.npy", "instrumental.flac"))
        if d.get("timing", 1) < TIMING and ready and d["source"]["kind"] != "user" and (settings()["online"] or d["source"]["kind"] != "lrclib"):
            yield file.parent


def process(vid, report=lambda stage: None):
    folder = SONGS / vid
    clock, last = {}, [None, time.time()]

    def stage(name):
        now = time.time()
        if last[0]:
            clock[last[0]] = round(now - last[1], 1)
        last[:] = [name, now]
        report(name)

    stage("read")
    meta = json.loads((folder / "meta.json").read_text("utf8"))
    src = next(folder.glob("source.*"))
    info = probe(src)

    def picture_job():      # the picture is a bonus: a song without it still works
        try:
            get_picture(src, info, folder)
            if (folder / "video.mp4").exists():
                make_small(folder)
                find_still(folder)
        except Exception as e:
            log.warning("no picture for %s: %s", vid, e)

    pictures = threading.Thread(target=picture_job)
    pictures.start()
    # Sound that starts later than the picture is filled up with silence, so both begin together.
    ffmpeg(*LOCAL, "-i", src, "-map", "0:a:0", "-af", "aresample=44100:async=1:first_pts=0", "-ac", "2", folder / "mix.wav")

    stage("separate")
    separate(folder / "mix.wav", folder)
    vocals = read16k(folder / "vocals.wav")

    stage("listen")
    language, segs = transcribe(vocals)
    (folder / "heard.json").write_text(json.dumps({"language": language, "segments": segs}, ensure_ascii=False), "utf8")

    stage("align")
    np.save(folder / "emissions.npy", align.emissions(vocals).astype(np.float16))
    np.save(folder / "loud.npy", align.loudness(vocals))
    (folder / "meta.json").write_text(json.dumps(meta, ensure_ascii=False), "utf8")
    make_timing(folder)
    find_beats(folder, folder / "instrumental.wav")

    stage("finish")
    for stem in ("vocals", "instrumental"):
        ffmpeg("-i", folder / f"{stem}.wav", "-c:a", "flac", "-sample_fmt", "s16", folder / f"{stem}.flac")
        (folder / f"{stem}.wav").unlink()
    (folder / "mix.wav").unlink()
    pictures.join()
    src.unlink()
    stage(None)
    meta.update(video="video.mp4" if (folder / "video.mp4").exists() else None, cover=(folder / "cover.jpg").exists())
    meta.update(ready=True, seconds=clock)
    (folder / "meta.json").write_text(json.dumps(meta, ensure_ascii=False), "utf8")
    return meta
