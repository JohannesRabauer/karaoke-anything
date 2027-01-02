"""Karaoke web server. Run with `python app.py`, add --lan to let other devices at home connect."""
import argparse
import asyncio
import json
import logging
import os
import queue
import re
import secrets
import shutil
import socket
import threading
import time
from functools import lru_cache
from hashlib import sha256
from statistics import median
from typing import Literal
from urllib.parse import unquote
from uuid import uuid4

# Before numpy is loaded: it would set aside half a gigabyte for calculations with many threads, which nothing here needs.
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")

import uvicorn
from fastapi import Body, Depends, FastAPI, Header, HTTPException, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import FileResponse, JSONResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles

import align
import lyrics
import pipeline
import work
from pipeline import SONGS, Problem
from turns import Turns

log = logging.getLogger("karaoke")
app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
STATIC = pipeline.Path(__file__).parent / "static"
MEDIA = {".flac": "audio/flac", ".mp4": "video/mp4", ".jpg": "image/jpeg"}

jobs = {}             # song id -> {stage, title, error, since}
splits = {}           # the same for finished songs whose instruments are taken apart. If that fails, the song must stay.
todo = queue.Queue()  # (what to do, song id)
MAX_WAITING = 20
server = None         # the running Server, which knows whether other devices may connect
changed = threading.Event()      # the queue, or a key in it
turns = Turns()       # the songs that were picked, in the order they will be sung
show = {"id": None}   # what the main screen is playing, so that phones can follow it
listeners = set()     # one queue per open page
EMOJIS = {"👏", "❤️", "🔥", "😂", "🎉", "🤘", "🐱", "🍅"}


def tell(**event):
    """Send an event to every open page. Safe to call from any thread."""
    if event.get("type") == "next":
        changed.set()
    for loop, q in list(listeners):
        try:
            loop.call_soon_threadsafe(lambda q=q: q.full() or q.put_nowait(event))
        except RuntimeError:      # that page's loop is gone
            pass


def worker():
    helper = work.Helper()
    while True:
        what, vid = todo.get()
        mine = splits if what == "split" else jobs
        job = mine[vid]

        def report(stage):
            if stage and stage != job["stage"]:
                job.update(stage=stage, since=time.time())

        try:
            helper.prepare(vid, report, what)
            mine.pop(vid, None)
            if mine is jobs:
                pace.cache_clear()
                tell(type="songs")
                tell(type="next")
        except Problem as e:
            job.update(stage="failed", error=str(e))
        except Exception as e:
            log.exception("processing %s failed", vid)
            text = "The graphics card ran out of memory. Close other apps that use it and try again." \
                if "out of memory" in str(e) else f"Something went wrong: {e}"
            job.update(stage="failed", error=text[:300])
        finally:
            if todo.empty() or job["stage"] == "failed":      # gives its memory back
                helper.close()
            if job["stage"] == "failed" and mine is jobs:      # don't leave half a song and its large wav files behind
                shutil.rmtree(SONGS / vid, ignore_errors=True)
                turns.drop(vid)
                tell(type="next")


# Seconds of work per minute of music on a mid-range graphics card. Songs made on this PC replace them.
STAGES = {"read": .2, "separate": 16, "listen": 8, "align": 2, "finish": .4}


@lru_cache(1)
def pace():
    """How fast this PC was with its latest songs, or None as long as nobody can tell."""
    past = []
    for p in SONGS.glob("*/meta.json"):
        try:
            m = json.loads(p.read_text("utf8"))
            past.append((m["added"], {k: m["seconds"][k] * 60 / m["duration"] for k in STAGES}))
        except (OSError, ValueError, KeyError, ZeroDivisionError):
            continue
    past = [s for _, s in sorted(past, key=lambda x: x[0])[-5:]]
    if past:
        return {k: median(s[k] for s in past) for k in STAGES}
    return STAGES if shutil.which("nvidia-smi") else None


def working():
    """Every song in the making, with its progress (0 to 1) and the seconds left, waiting time included."""
    now, wait, out, speed = time.time(), 0, [], pace()
    fresh = not any(pipeline.MODELS.glob("*.ckpt"))      # the AI models are still to be downloaded
    for vid, job in list(jobs.items()):
        d = {"id": vid, "elapsed": now - job["since"], **job, "part": None, "left": None, "setup": fresh}
        if speed and not fresh and job["stage"] != "failed":
            need = {k: v * (job["duration"] or 240) / 60 for k, v in speed.items()}
            names = list(need)
            at = names.index(job["stage"]) if job["stage"] in names else -1
            # A stage that takes longer than usual creeps on instead of standing at zero.
            here = need[names[at]] if at >= 0 else 0
            rest = max(here - d["elapsed"], here * .15 / (1 + d["elapsed"] / (here + 1))) if at >= 0 else 0
            left = rest + sum(need[k] for k in names[at + 1:])
            d["part"] = round(1 - left / sum(need.values()), 3)
            wait += left
            d["left"] = round(wait)
        out.append(d)
    return out


def refresh_library():
    """Gives songs made by an older version the better lyrics, timing, beats, a light video and the search for still pictures, whenever there is nothing else to do."""
    for video in SONGS.glob("*/video.mp4"):
        for name, make in (("small.mp4", pipeline.make_small), ("still.json", pipeline.find_still)):
            if (video.parent / name).exists() or not is_ready(video.parent.name):
                continue
            while any(j["stage"] != "failed" for j in list(jobs.values())):
                time.sleep(5)
            try:
                make(video.parent)
            except Exception as e:
                log.warning("no %s for %s: %s", name, video.parent.name, e)
    for folder in pipeline.outdated():
        while any(j["stage"] != "failed" for j in list(jobs.values())):
            time.sleep(5)
        try:
            pipeline.make_timing(folder, again=True)
        except Exception as e:
            log.warning("could not time %s again: %s", folder.name, e)
        time.sleep(1)
    for music in SONGS.glob("*/instrumental.flac"):
        if not (music.parent / "beats.json").exists():
            pipeline.find_beats(music.parent, music)


@lru_cache(1)
def host_key():
    """Turns a phone into the host's remote control. It is part of a link that only this PC shows."""
    file = pipeline.HOME / "host.key"
    if not file.exists():
        file.write_text(secrets.token_urlsafe(16), "utf8")
    return file.read_text("utf8").strip()


def this_pc(request: Request):
    if request.client.host not in ("127.0.0.1", "::1"):
        raise HTTPException(403, "Only the PC running the karaoke can do that.")


def tune_ahead():
    """Makes the queued songs in the keys they will be sung in, so that nobody waits for that on stage."""
    while True:
        changed.wait()
        time.sleep(1.5)      # somebody may still be pressing + and -
        changed.clear()
        for s in list(turns.songs)[:3]:
            try:
                key = waiting(s, "")["key"]
                if key and is_ready(s["id"]) and not changed.is_set():
                    for name in ("instrumental", "vocals"):
                        pipeline.in_key(folder_of(s["id"]), name, key)
            except Exception as e:      # it is tried again when the song is loaded
                log.warning("could not change the key of %s: %s", s["id"], e)


def host_only(request: Request):
    """Guests on the network may add and play songs. Removing and rewriting is for this PC and the host's phone."""
    if not secrets.compare_digest(request.headers.get("x-host", "").encode(), host_key().encode()):
        this_pc(request)


def stage_only(request: Request):
    """The screen everyone sings to may do a few things more, wherever it is."""
    if request.client.host != show.get("from"):
        host_only(request)


def folder_of(vid):
    if not re.fullmatch(r"[\w-]{11}", vid):
        raise HTTPException(404)
    return SONGS / vid


def meta_of(vid):
    try:
        m = json.loads((folder_of(vid) / "meta.json").read_text("utf8"))
    except (OSError, ValueError):
        raise HTTPException(404, "This song isn't in your library.")
    if not m.get("ready"):
        raise HTTPException(404, "This song isn't finished yet.")
    return m


@app.exception_handler(Problem)
def problem(_, e):
    return JSONResponse({"detail": str(e)}, 400)


@lru_cache(5000)
def language(file, changed):
    try:
        return json.loads(file.read_text("utf8")).get("language")
    except (OSError, ValueError):
        return None


@app.get("/api/songs")
def songs():
    out = []
    for p in SONGS.glob("*/meta.json"):
        try:
            m = json.loads(p.read_text("utf8"))
        except (OSError, ValueError):
            continue
        if m.get("ready"):
            file = p.parent / "lyrics.json"
            out.append({k: m.get(k) for k in ("id", "title", "artist", "track", "duration", "added", "cover")}
                       | {"sung": pipeline.memory(m["id"]).get("sung", 0), "language": language(file, file.stat().st_mtime if file.exists() else 0)})
    return {"songs": sorted(out, key=lambda m: -m["added"]), "jobs": working()}


def enqueue(vid, meta):
    jobs.pop(vid, None)      # a second try goes to the end of the line
    jobs[vid] = {"stage": "queued", "title": meta["title"], "duration": meta["duration"], "error": None, "since": time.time()}
    todo.put(("process", vid))


@app.post("/api/songs")
async def add(request: Request, x_file_name: str = Header()):
    """Takes a music or video file as the request body. The custom header keeps other websites from calling this."""
    name = unquote(x_file_name)
    kind = pipeline.Path(name).suffix.lower()
    if kind not in pipeline.KINDS:
        raise Problem("This kind of file can't be used. Try an audio or video file such as MP3 or MP4.")
    if todo.qsize() >= MAX_WAITING:
        raise Problem("The queue is full. Try again when a few songs are done.")
    inbox = pipeline.HOME / "inbox"
    inbox.mkdir(parents=True, exist_ok=True)
    tmp, digest, size = inbox / (uuid4().hex + kind), sha256(), 0
    room = shutil.disk_usage(inbox).free - 2 * 1024 ** 3
    try:
        with tmp.open("wb") as f:
            async for chunk in request.stream():
                size += len(chunk)
                if size > min(pipeline.MAX_BYTES, room):
                    raise Problem("This file is too big, or the disk is full.")
                digest.update(chunk)
                f.write(chunk)
        vid = digest.hexdigest()[:11]      # the same file again is the same song
        try:
            meta_of(vid)
            return {"id": vid, "ready": True}
        except HTTPException:
            pass
        meta = await run_in_threadpool(pipeline.describe, tmp, name)
        if vid not in jobs or jobs[vid]["stage"] == "failed":
            folder = SONGS / vid
            shutil.rmtree(folder, ignore_errors=True)
            folder.mkdir(parents=True)
            tmp.replace(folder / f"source{kind}")
            (folder / "meta.json").write_text(json.dumps({"id": vid, **meta}, ensure_ascii=False), "utf8")
            enqueue(vid, meta)
            tell(type="songs")
        return {"id": vid, "ready": False}
    finally:
        tmp.unlink(missing_ok=True)


@app.get("/api/settings")
def get_settings():
    return pipeline.settings()


@app.put("/api/settings", dependencies=[Depends(host_only)])
def put_settings(online: bool = Body(embed=True)):
    return pipeline.settings(online=online)


@app.put("/api/network", dependencies=[Depends(this_pc)])
async def put_network(lan: bool = Body(embed=True)):
    """Lets the other devices at home in, or only this PC. It stays like that after the next start."""
    if lan != bool(server.door):
        await server.open() if lan else server.close()
    pipeline.settings(lan=lan)
    tell(type="next")
    return {"address": server.address}


@app.delete("/api/songs/{vid}", dependencies=[Depends(host_only)])
def remove(vid: str):
    f = folder_of(vid)
    if vid in jobs:
        if jobs[vid]["stage"] != "failed":
            raise HTTPException(409, "This song is still being prepared.")
        jobs.pop(vid)
    if splits.get(vid, {"stage": "failed"})["stage"] != "failed":
        raise HTTPException(409, "This song is still being prepared.")
    splits.pop(vid, None)
    if f.is_dir():
        shutil.rmtree(f)
        pipeline.memory(vid, forget=True)
    turns.drop(vid)
    tell(type="next")
    return {"ok": True}


@app.get("/api/songs/{vid}")
def song(vid: str):
    m = meta_of(vid)
    extra = lambda name: json.loads(f.read_text("utf8")) if (f := folder_of(vid) / name).exists() else []
    small = "small.mp4" if m.get("video") and (folder_of(vid) / "small.mp4").exists() else None
    return {**m, "small": small, "key": pipeline.memory(vid).get("key", 0), "lyrics": json.loads((folder_of(vid) / "lyrics.json").read_text("utf8")),
            "beats": extra("beats.json"), "still": extra("still.json"), "parts": pipeline.has_parts(folder_of(vid))}


@app.get("/api/songs/{vid}/parts")
def parts(vid: str):
    """Whether the instruments of a song can be played on their own, and how far that is."""
    meta = meta_of(vid)
    job, speed = splits.get(vid), pace()
    if not job:
        return {"ready": pipeline.has_parts(folder_of(vid)), "stage": None}
    # Measured against the time that taking the voice out needs.
    need = {"queued": 1.4, "parts": 1.4, "notes": .5}.get(job["stage"], 0) * (speed["separate"] if speed else 0) * meta["duration"] / 60
    left = speed and max(1, need - (time.time() - job["since"]) * (job["stage"] != "queued"))
    return {"ready": False, "stage": job["stage"], "error": job["error"], "left": left and round(left),
            "setup": not (pipeline.MODELS / pipeline.DRUMS_MODEL).exists()}


@app.post("/api/songs/{vid}/parts", dependencies=[Depends(stage_only)])
def make_parts(vid: str):
    """Takes the instruments of a song apart, for playing along."""
    meta_of(vid)
    if not pipeline.has_parts(folder_of(vid)) and splits.get(vid, {"stage": "failed"})["stage"] == "failed":
        if shutil.disk_usage(SONGS).free < 2 * 1024 ** 3:
            raise Problem("There is not enough free space on the disk.")
        splits[vid] = {"stage": "queued", "error": None, "since": time.time()}
        todo.put(("split", vid))
    return parts(vid)


@app.get("/api/songs/{vid}/notes")
def get_notes(vid: str):
    """What the drums, the guitar and the singer do, for learning it."""
    meta_of(vid)
    if not pipeline.has_parts(folder_of(vid)):
        raise HTTPException(404)
    return json.loads((folder_of(vid) / "notes.json").read_text("utf8"))


@app.get("/api/songs/{vid}/candidates")
def candidates(vid: str, artist: str = "", track: str = ""):
    m = meta_of(vid)
    heard = json.loads((folder_of(vid) / "heard.json").read_text("utf8"))
    words = [tuple(w) for s in heard["segments"] for w in s["words"]]
    found = lyrics.search(artist.strip() or m["artist"], track.strip() or m["track"])
    for c in found:
        c["similarity"] = round(lyrics.match(c["lines"], words)[0], 2)
        c["timed"] = c["lines"][0]["start"] is not None
        c["text"] = "\n".join(l["text"] for l in c["lines"])
    found.sort(key=lambda c: -c["similarity"])
    return found[:12]


@app.put("/api/songs/{vid}/lyrics", dependencies=[Depends(host_only)])
def set_lyrics(vid: str, lines: list[dict] | None = Body(None), text: str | None = Body(None), tapped: bool = Body(False)):
    meta_of(vid)
    if text is not None:
        lines = lyrics.parse(text[:20000])
    if not lines:
        raise Problem("There are no lyrics in there.")
    clean = [{"text": str(l["text"])[:300], "start": l.get("start"), "end": l.get("end"), "tapped": bool(l.get("tapped"))} for l in lines[:400]]
    if tapped:      # somebody pressed a key whenever a line began
        if any(not isinstance(l["start"], (int, float)) or not isinstance(l["end"], (int, float)) for l in clean):
            raise HTTPException(422)
        return pipeline.tap_timing(folder_of(vid), clean)
    return pipeline.make_timing(folder_of(vid), clean)


@app.put("/api/songs/{vid}/key", dependencies=[Depends(stage_only)])
def set_key(vid: str, key: int = Body(embed=True, ge=-pipeline.KEYS, le=pipeline.KEYS)):
    """Remembers in which key a song is sung here, in semitones from the original."""
    meta_of(vid)
    return pipeline.memory(vid, key=key)


@app.post("/api/songs/{vid}/sung", dependencies=[Depends(stage_only)])
def count_sung(vid: str):
    meta_of(vid)
    return pipeline.memory(vid, sung=pipeline.memory(vid).get("sung", 0) + 1)


def is_ready(vid):
    try:
        return bool(meta_of(vid))
    except HTTPException:
        return False


def waiting(s, address):
    """A song in the queue, as the page at `address` may see it."""
    ready = is_ready(s["id"])
    m = meta_of(s["id"]) if ready else jobs.get(s["id"], {})
    return {k: m.get(k) for k in ("title", "artist", "track", "duration")} | {
        "id": s["id"], "ready": ready, "singers": s["singers"], "votes": len(s["votes"]), "voted": address in s["votes"],
        "mine": s["address"] == address, "parts": ready and pipeline.has_parts(folder_of(s["id"])), "key": pipeline.memory(s["id"]).get("key", 0) if s["key"] is None else s["key"]}


@app.get("/api/party")
def get_party(request: Request):
    url = server and server.address
    return {"address": url, "url": url and url + "/remote", "qr": url and code(url + "/remote"), "next": [waiting(s, request.client.host) for s in list(turns.songs)]}


@app.get("/api/host", dependencies=[Depends(this_pc)])
def host_link():
    """The link that makes a phone the remote control. The key stands behind the #, so it is never sent by accident."""
    if not (server and server.address):
        return {"url": None}
    url = f"{server.address}/remote#host={host_key()}"
    return {"url": url, "qr": code(url)}


@lru_cache(4)
def code(url):
    import segno
    return segno.make(url).svg_inline(border=1, omitsize=True)


@app.post("/api/next")
def add_next(request: Request, id: str = Body(), singer: str = Body("", max_length=60), key: int | None = Body(None, ge=-pipeline.KEYS, le=pipeline.KEYS)):
    """Songs that are still being prepared can be picked, too."""
    if jobs.get(id, {}).get("stage", "failed") == "failed":
        meta_of(id)
    if len(turns.songs) >= MAX_WAITING and not turns.find(id):
        raise Problem("The list is full. Sing a few songs first.")
    turns.add(id, " ".join(singer.split())[:24], request.client.host, key)
    tell(type="next")
    return get_party(request)["next"]


@app.post("/api/next/take")
def take_next(request: Request):
    if show.get("from"):      # before the first song, any screen may become the main one
        stage_only(request)
    song = turns.take(is_ready)
    tell(type="next")
    return waiting(song, request.client.host) if song else {}


@app.post("/api/next/{vid}/vote")
def vote_next(vid: str, request: Request):
    turns.vote(vid, request.client.host)
    tell(type="next")
    return get_party(request)["next"]


@app.post("/api/next/{vid}/first", dependencies=[Depends(host_only)])
def first_next(vid: str, request: Request):
    turns.put_first(vid)
    tell(type="next")
    return get_party(request)["next"]


def own_pick(vid: str, request: Request):
    """People may change what they picked themselves. The rest is up to the host and the main screen."""
    s = turns.find(vid)
    if not s or s["address"] != request.client.host:
        stage_only(request)


@app.put("/api/next/{vid}/key", dependencies=[Depends(own_pick)])
def key_next(vid: str, request: Request, key: int = Body(embed=True, ge=-pipeline.KEYS, le=pipeline.KEYS)):
    s = turns.find(vid)
    if s:
        s["key"] = key
        tell(type="next")
    return get_party(request)["next"]


@app.delete("/api/next/{vid}", dependencies=[Depends(own_pick)])
def drop_next(vid: str, request: Request):
    turns.drop(vid)
    tell(type="next")
    return get_party(request)["next"]


@app.post("/api/control", dependencies=[Depends(host_only)])
def control(do: Literal["toggle", "skip", "again", "music", "voice", "key", "back", "style"] = Body(), value: float = Body(0, ge=-20, le=20)):
    """The host's phone presses a button on the main screen."""
    tell(type="control", do=do, value=value, screen=show.get("screen"))
    return {"ok": True}


@app.get("/api/clock")
def clock():
    """Phones compare their clocks with this one."""
    return time.time()


@app.get("/api/show")
def get_show():
    return {k: v for k, v in show.items() if k != "from"} | {"now": time.time()}


@app.put("/api/show")
def put_show(request: Request, id: str | None = Body(None), screen: str = Body(max_length=40), playing: bool = Body(False),
             position: float = Body(0, ge=0, le=7200), at: float = Body(0), nudge: float = Body(0, ge=-10, le=10),
             back: str = Body("video", pattern="^[a-z]{1,10}$"), style: str = Body("fill", pattern="^[a-z]{1,10}$"),
             music: float = Body(1, ge=0, le=1), voice: float = Body(0, ge=0, le=1), key: int = Body(0, ge=-12, le=12),
             singers: list[str] = Body([], max_length=6)):
    """The main screen says what it plays: `position` seconds of the song were heard at the clock time `at`."""
    if id is None and show.get("screen") != screen:
        return {"ok": False}      # another screen has taken over in the meantime
    if id is not None:
        meta_of(id)
    show.clear()
    show.update(id=id, screen=screen, playing=playing, position=position, at=at, nudge=nudge, back=back, style=style,
                music=music, voice=voice, key=key, singers=[s[:24] for s in singers])
    tell(type="show", **show)
    show["from"] = request.client.host
    return {"ok": True}


@app.post("/api/react")
def react(emoji: str = Body(embed=True)):
    if emoji not in EMOJIS:
        raise HTTPException(400, "Unknown emoji.")
    tell(type="react", emoji=emoji)
    return {"ok": True}


@app.get("/api/events")
async def events():
    async def stream():
        me = (asyncio.get_running_loop(), asyncio.Queue(100))
        listeners.add(me)
        try:
            yield ": hello\n\n"
            while True:
                try:
                    yield f"data: {json.dumps(await asyncio.wait_for(me[1].get(), 15))}\n\n"
                except asyncio.TimeoutError:
                    yield ": still here\n\n"
        finally:
            listeners.discard(me)
    return StreamingResponse(stream(), media_type="text/event-stream")


@app.get("/media/{vid}/{name}")
def media(vid: str, name: str):
    p = folder_of(vid) / name
    other = re.fullmatch(r"([a-z]+)_([+-]\d)(?:@(\d\d))?\.flac", name)      # in another key or speed, or without instruments: made when first asked for
    if other and other[1] in pipeline.SOUNDS and is_ready(vid) and (pipeline.has_parts(p.parent) or other[1] in ("vocals", "instrumental")):
        key, speed = int(other[2]), int(other[3] or 100)
        if abs(key) <= pipeline.KEYS and speed in pipeline.SPEEDS and (key or other[3] or other[1] == "rest"):
            return FileResponse(pipeline.in_key(p.parent, other[1], key, speed), media_type="audio/flac")
    if not re.fullmatch(r"(vocals|instrumental|drums|guitar|video|small|cover)\.\w+", name) or p.suffix not in MEDIA or not p.is_file():
        raise HTTPException(404)
    return FileResponse(p, media_type=MEDIA[p.suffix])


@app.middleware("http")
async def fresh(request, call_next):
    r = await call_next(request)
    if not request.url.path.startswith("/media"):
        r.headers["Cache-Control"] = "no-cache"
    return r


@app.get("/remote")
def remote():
    return FileResponse(STATIC / "remote.html")


app.mount("/", StaticFiles(directory=STATIC, html=True))


def network_address():
    """This PC's address on the home network. Nothing is sent: UDP connect only picks a route."""
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
        try:
            s.connect(("192.0.2.1", 9))
            return s.getsockname()[0]
        except OSError:
            return socket.gethostname()


class Server(uvicorn.Server):
    """Serves this PC, and through a second door the other devices at home. That one can be opened and closed at any time."""

    def __init__(self, port, lan=False):
        super().__init__(uvicorn.Config(app, host="127.0.0.1", port=port, log_level="warning", timeout_graceful_shutdown=2))
        self.lan, self.door = lan, None

    @property
    def address(self):
        return f"http://{network_address()}:{self.config.port}" if self.door else None

    async def startup(self, sockets=None):
        await super().startup(sockets)
        if self.lan:
            try:
                await self.open()
            except Problem as e:
                print(e, flush=True)

    async def open(self):
        def connection():
            return self.config.http_protocol_class(config=self.config, server_state=self.server_state, app_state=self.lifespan.state)
        for host in ("0.0.0.0", network_address()):      # all networks at once works on Windows only
            try:
                self.door = await asyncio.get_running_loop().create_server(connection, host, self.config.port)
                break
            except OSError:
                pass
        else:
            raise Problem("Other devices can't be let in. Is this PC connected to a network?")
        self.servers.append(self.door)
        print(f"Other devices in this network can use the app at {self.address}", flush=True)

    def close(self):
        self.servers.remove(self.door)
        self.door.close()
        self.door = None
        for c in list(self.server_state.connections):      # and whoever is still inside
            if c.client and c.client[0] != "127.0.0.1":
                c.transport.close()


if __name__ == "__main__":
    a = argparse.ArgumentParser()
    a.add_argument("--lan", action="store_true", help="allow other devices on your network")
    a.add_argument("--local", action="store_true", help="allow only this PC, whatever was chosen in the app")
    a.add_argument("--port", type=int, default=8765)
    a.add_argument("--open", action="store_true", help="open the browser")
    o = a.parse_args()
    logging.basicConfig(level=logging.WARNING)
    SONGS.mkdir(parents=True, exist_ok=True)
    pipeline.prepare_tools()
    shutil.rmtree(pipeline.HOME / "inbox", ignore_errors=True)
    for src in SONGS.glob("*/source.*"):      # songs that were still waiting when the app was closed
        try:
            enqueue(src.parent.name, json.loads((src.parent / "meta.json").read_text("utf8")))
        except (OSError, ValueError, KeyError):
            log.warning("ignoring %s", src.parent)
    threading.Thread(target=worker, daemon=True).start()
    threading.Thread(target=refresh_library, daemon=True).start()
    threading.Thread(target=tune_ahead, daemon=True).start()
    if o.open:
        import webbrowser
        threading.Timer(1.5, webbrowser.open, [f"http://localhost:{o.port}"]).start()
    print(f"Karaoke is running at http://localhost:{o.port}  (Ctrl+C stops it)", flush=True)
    server = Server(o.port, lan=o.lan or not o.local and pipeline.settings().get("lan", False))
    server.run()
