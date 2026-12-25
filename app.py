"""Karaoke web server. Run with `python app.py`, add --lan to let phones and TVs at home connect."""
import argparse
import asyncio
import json
import logging
import queue
import re
import shutil
import socket
import threading
import time
from hashlib import sha256
from urllib.parse import unquote
from uuid import uuid4

import uvicorn
from fastapi import Body, Depends, FastAPI, Header, HTTPException, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import FileResponse, JSONResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles

import align
import lyrics
import pipeline
from pipeline import SONGS, Problem

log = logging.getLogger("karaoke")
app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
STATIC = pipeline.Path(__file__).parent / "static"
MEDIA = {".flac": "audio/flac", ".mp4": "video/mp4", ".jpg": "image/jpeg"}

jobs = {}             # song id -> {stage, title, error, since}
todo = queue.Queue()
gpu = threading.Lock()
MAX_WAITING = 20
party = {"url": None, "qr": None, "next": []}     # address for guests, and songs they picked
listeners = set()     # one queue per open page
EMOJIS = {"👏", "❤️", "🔥", "😂", "🎉", "🤘", "🐱", "🍅"}


def tell(**event):
    """Send an event to every open page. Safe to call from any thread."""
    for loop, q in list(listeners):
        try:
            loop.call_soon_threadsafe(lambda q=q: q.full() or q.put_nowait(event))
        except RuntimeError:      # that page's loop is gone
            pass


def worker():
    while True:
        vid = todo.get()
        job = jobs[vid]

        def report(stage):
            if stage and stage != job["stage"]:
                job.update(stage=stage, since=time.time())

        try:
            with gpu:
                pipeline.process(vid, report)
            jobs.pop(vid, None)
            tell(type="songs")
        except Problem as e:
            job.update(stage="failed", error=str(e))
        except Exception as e:
            log.exception("processing %s failed", vid)
            text = "The graphics card ran out of memory. Close other apps that use it and try again." \
                if "out of memory" in str(e) else f"Something went wrong: {e}"
            job.update(stage="failed", error=text[:300])
        finally:
            pipeline.free_gpu()
            if job["stage"] == "failed":      # don't leave half a song and its large wav files behind
                shutil.rmtree(SONGS / vid, ignore_errors=True)


def host_only(request: Request):
    """Guests on the network may add and play songs. Removing and rewriting is for this PC."""
    if request.client.host not in ("127.0.0.1", "::1"):
        raise HTTPException(403, "Only the PC running the karaoke can do that.")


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


@app.get("/api/songs")
def songs():
    out = []
    for p in SONGS.glob("*/meta.json"):
        try:
            m = json.loads(p.read_text("utf8"))
        except (OSError, ValueError):
            continue
        if m.get("ready"):
            out.append({k: m.get(k) for k in ("id", "title", "artist", "track", "duration", "added", "cover")})
    now = time.time()
    working = [{"id": k, "elapsed": now - v["since"], **v} for k, v in list(jobs.items())]
    return {"songs": sorted(out, key=lambda m: -m["added"]), "jobs": working}


def enqueue(vid, meta):
    jobs[vid] = {"stage": "queued", "title": meta["title"], "duration": meta["duration"], "error": None, "since": time.time()}
    todo.put(vid)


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


@app.delete("/api/songs/{vid}", dependencies=[Depends(host_only)])
def remove(vid: str):
    f = folder_of(vid)
    if vid in jobs:
        if jobs[vid]["stage"] != "failed":
            raise HTTPException(409, "This song is still being prepared.")
        jobs.pop(vid)
    if f.is_dir():
        shutil.rmtree(f)
    return {"ok": True}


@app.get("/api/songs/{vid}")
def song(vid: str):
    m = meta_of(vid)
    return {**m, "lyrics": json.loads((folder_of(vid) / "lyrics.json").read_text("utf8"))}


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
def set_lyrics(vid: str, lines: list[dict] | None = Body(None), text: str | None = Body(None)):
    meta_of(vid)
    if text is not None:
        lines = lyrics.parse(text[:20000])
    if not lines:
        raise Problem("There are no lyrics in there.")
    clean = [{"text": str(l["text"])[:300], "start": l.get("start"), "end": l.get("end")} for l in lines[:400]]
    return pipeline.make_timing(folder_of(vid), clean)


@app.get("/api/party")
def get_party():
    return party


@app.post("/api/next")
def add_next(id: str = Body(embed=True)):
    m = meta_of(id)
    if len(party["next"]) >= MAX_WAITING:
        raise Problem("The list is full. Sing a few songs first.")
    if all(s["id"] != id for s in party["next"]):
        party["next"].append({k: m.get(k) for k in ("id", "title", "artist", "track")})
        tell(type="next")
    return party["next"]


@app.post("/api/next/take")
def take_next():
    song = party["next"].pop(0) if party["next"] else {}
    tell(type="next")
    return song


@app.delete("/api/next/{vid}", dependencies=[Depends(host_only)])
def drop_next(vid: str):
    party["next"][:] = [s for s in party["next"] if s["id"] != vid]
    tell(type="next")
    return party["next"]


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
    if not re.fullmatch(r"(vocals|instrumental|video|cover)\.\w+", name) or p.suffix not in MEDIA or not p.is_file():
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


if __name__ == "__main__":
    a = argparse.ArgumentParser()
    a.add_argument("--lan", action="store_true", help="allow other devices on your network")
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
    if o.open:
        import webbrowser
        threading.Timer(1.5, webbrowser.open, [f"http://localhost:{o.port}"]).start()
    if o.lan:
        import segno
        party["url"] = f"http://{network_address()}:{o.port}/remote"
        party["qr"] = segno.make(party["url"]).svg_inline(scale=4, border=1)
        print(f"Guests on your Wi-Fi can join at {party['url']}")
    print(f"Karaoke is running at http://localhost:{o.port}  (Ctrl+C stops it)", flush=True)
    uvicorn.run(app, host="0.0.0.0" if o.lan else "127.0.0.1", port=o.port, log_level="warning",
                timeout_graceful_shutdown=2)
