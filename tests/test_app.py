import importlib
import json
import socket
import sys
from pathlib import Path

import numpy as np
import pytest
from fastapi.testclient import TestClient

ROOT = Path(__file__).parent.parent
sys.path[:0] = [str(ROOT), str(ROOT / "tools")]


@pytest.fixture(scope="module")
def app(tmp_path_factory):
    with pytest.MonkeyPatch.context() as mp:
        mp.setenv("KARAOKE_HOME", str(tmp_path_factory.mktemp("home")))
        for name in ("pipeline", "work", "make_demo", "app"):
            sys.modules.pop(name, None)
        importlib.import_module("make_demo").make()
        yield importlib.import_module("app").app


@pytest.fixture
def host(app):
    return TestClient(app, client=("127.0.0.1", 5000))


@pytest.fixture
def guest(app):
    return TestClient(app, client=("192.168.0.9", 5000))


DEMO = "demo_twinkl"


def test_pages(host):
    for path in ("/", "/remote", "/app.js", "/remote.js", "/watch.js", "/jobs.js", "/songbook.js", "/taps.js", "/remote.css", "/home.css", "/show.js", "/sync.js", "/upload.js", "/style.css"):
        assert host.get(path).status_code == 200


def test_song_and_media(host):
    assert [s["id"] for s in host.get("/api/songs").json()["songs"]] == [DEMO]
    song = host.get(f"/api/songs/{DEMO}").json()
    assert len(song["lyrics"]["lines"]) == 6
    part = host.get(f"/media/{DEMO}/vocals.flac", headers={"Range": "bytes=0-3"})
    assert part.status_code == 206 and part.content == b"fLaC"


@pytest.mark.parametrize("path", [f"/media/{DEMO}/meta.json", f"/media/{DEMO}/..%2F..%2Fapp.py", "/media/..%2Fx/vocals.flac"])
def test_other_files_are_private(host, path):
    assert host.get(path).status_code == 404


def test_adding_a_file(guest, tmp_path, monkeypatch):
    pipeline, app_module = sys.modules["pipeline"], sys.modules["app"]
    pipeline.prepare_tools()
    pipeline.ffmpeg("-f", "lavfi", "-i", "sine=d=1", tmp_path / "t.mp3")
    data = (tmp_path / "t.mp3").read_bytes()
    add = lambda name, body=data: guest.post("/api/songs", content=body, headers={"X-File-Name": name})
    r = add("Gr%C3%B6nemeyer%20-%20Mensch.mp3").json()
    assert not r["ready"] and list((pipeline.SONGS / r["id"]).glob("source.mp3"))
    assert guest.get("/api/songs").json()["jobs"][0]["title"] == "Grönemeyer - Mensch"
    assert add("again.mp3").json()["id"] == r["id"] and app_module.todo.qsize() == 1
    assert add("notes.txt").status_code == add("broken.mp3", b"x").status_code == 400
    assert guest.post("/api/songs", content=data).status_code == 422      # what another website could send
    monkeypatch.setattr(pipeline, "MAX_BYTES", 100)
    assert "too big" in add("big.mp3").json()["detail"]
    assert not list((pipeline.HOME / "inbox").iterdir())


def test_online_lyrics_are_off_until_the_host_turns_them_on(guest, host):
    assert guest.get("/api/settings").json() == {"online": False}
    assert guest.put("/api/settings", json={"online": True}).status_code == 403
    assert host.put("/api/settings", json={"online": True}).json() == {"online": True}
    host.put("/api/settings", json={"online": False})


def test_guests_can_queue_but_not_remove(guest, host, app):
    other = TestClient(app, client=("192.168.0.11", 5000))
    assert guest.post("/api/next", json={"id": DEMO}).json()[0]["id"] == DEMO
    guest.post("/api/next", json={"id": DEMO})
    assert len(guest.get("/api/party").json()["next"]) == 1
    assert other.delete(f"/api/next/{DEMO}").status_code == 403
    assert guest.delete(f"/api/songs/{DEMO}").status_code == 403
    assert guest.put(f"/api/songs/{DEMO}/lyrics", json={"text": "x"}).status_code == 403
    assert host.post("/api/next/take").json()["id"] == DEMO
    assert host.post("/api/next/take").json() == {}


def test_the_show_reaches_everyone(guest, host):
    say = lambda who, **d: who.put("/api/show", json={"screen": "tv", "playing": True, "position": 3.5, "at": 100.0, **d})
    assert say(guest, id=DEMO).json() == {"ok": True}
    seen = host.get("/api/show").json()
    assert (seen["id"], seen["position"], seen["at"]) == (DEMO, 3.5, 100.0) and "from" not in seen
    assert say(guest, id="notinthebox").status_code == 404
    assert say(guest, id=DEMO, back="<script>").status_code == 422
    guest.post("/api/next", json={"id": DEMO})
    assert guest.delete(f"/api/next/{DEMO}").json() == []      # the main screen may skip, even if it isn't this PC
    assert say(host, id=None, screen="other").json() == {"ok": False}
    assert say(guest, id=None).json() == {"ok": True} and host.get("/api/show").json()["id"] is None
    assert abs(host.get("/api/clock").json() - host.get("/api/show").json()["now"]) < 5


def test_time_left(app, host, monkeypatch):
    module, now = sys.modules["app"], sys.modules["app"].time.time()
    models = sys.modules["pipeline"].MODELS
    models.mkdir(parents=True, exist_ok=True)
    (models / "voice.ckpt").touch()
    monkeypatch.setattr(module, "pace", lambda: {"read": 0, "separate": 20, "listen": 5, "align": 4, "finish": 1})
    job = lambda stage, age: {"stage": stage, "title": "x", "duration": 120, "error": None, "since": now - age}
    monkeypatch.setattr(module, "jobs", {"a": job("separate", 10), "b": job("queued", 10), "c": job("separate", 500)})
    a, b, c = host.get("/api/songs").json()["jobs"]
    assert abs(a["left"] - 50) <= 1 and abs(a["part"] - 1 / 6) < .02
    assert abs(b["left"] - 110) <= 1 and b["part"] == 0
    assert 20 <= c["left"] - b["left"] < 27 and c["part"] < .7
    monkeypatch.setattr(module, "pace", lambda: None)
    assert host.get("/api/songs").json()["jobs"][0]["left"] is None


def test_older_songs_are_timed_again(app):
    pipeline = sys.modules["pipeline"]
    file = pipeline.SONGS / DEMO / "lyrics.json"
    assert [f.name for f in pipeline.outdated()] == []      # the demo has none of the files this needs
    for n in ("heard.json", "emissions.npy", "loud.npy"):
        (file.parent / n).touch()
    before = file.read_text("utf8")
    old = {**__import__("json").loads(before), "source": {"kind": "transcribed"}}
    old.pop("timing", None)
    write = lambda d: file.write_text(__import__("json").dumps(d), "utf8")
    write(old)
    assert [f.name for f in pipeline.outdated()] == [DEMO]
    write({**old, "source": {"kind": "user"}})
    assert not list(pipeline.outdated())
    write({**old, "source": {"kind": "lrclib"}})      # would need the internet, which is switched off
    assert not list(pipeline.outdated())
    file.write_text(before, "utf8")


def test_reactions(guest):
    assert guest.post("/api/react", json={"emoji": "🔥"}).status_code == 200
    assert guest.post("/api/react", json={"emoji": "<b>"}).status_code == 400


def test_names_votes_and_keys_in_the_queue(guest, host, app):
    module, friend = sys.modules["app"], TestClient(app, client=("192.168.0.10", 5000))
    module.show.clear()
    s = guest.post("/api/next", json={"id": DEMO, "singer": "  Anna   Lena "}).json()[0]
    assert s["singers"] == ["Anna Lena"] and s["mine"] and s["ready"] and s["key"] == 0
    s = friend.post("/api/next", json={"id": DEMO, "singer": "Ben"}).json()[0]
    assert s["singers"] == ["Anna Lena", "Ben"] and not s["mine"]
    assert friend.post(f"/api/next/{DEMO}/vote").json()[0]["votes"] == 1 and friend.post(f"/api/next/{DEMO}/vote").json()[0]["votes"] == 0
    assert friend.put(f"/api/next/{DEMO}/key", json={"key": 2}).status_code == 403
    assert guest.put(f"/api/next/{DEMO}/key", json={"key": -2}).json()[0]["key"] == -2
    assert guest.put(f"/api/next/{DEMO}/key", json={"key": 9}).status_code == 422
    assert friend.delete(f"/api/next/{DEMO}").status_code == friend.post(f"/api/next/{DEMO}/first").status_code == 403
    assert guest.delete(f"/api/next/{DEMO}").json() == []      # people may change their mind


def test_songs_can_be_picked_while_they_are_prepared(guest, host, monkeypatch):
    module = sys.modules["app"]
    monkeypatch.setattr(module, "jobs", {"abcdefghijk": {"stage": "separate", "title": "Soon", "duration": 100, "error": None, "since": 0}})
    guest.post("/api/next", json={"id": "abcdefghijk"})
    assert guest.post("/api/next", json={"id": DEMO}).json()[0] | {"title": "Soon", "ready": False} == guest.get("/api/party").json()["next"][0]
    assert host.post("/api/next/take").json()["id"] == DEMO      # nobody waits for a song that isn't finished
    assert host.post("/api/next/take").json() == {}
    assert guest.post("/api/next", json={"id": "nothing_yet"}).status_code == 404
    module.turns.drop("abcdefghijk")


def test_the_hosts_phone(guest, host):
    assert guest.get("/api/host").status_code == guest.post("/api/control", json={"do": "skip"}).status_code == 403
    key = {"X-Host": sys.modules["app"].host_key()}
    assert guest.post("/api/control", json={"do": "skip"}, headers=key).json() == {"ok": True}
    assert guest.post("/api/control", json={"do": "format"}, headers=key).status_code == 422
    assert guest.post("/api/control", json={"do": "skip"}, headers={"X-Host": "guess"}).status_code == 403
    assert guest.get("/api/host", headers=key).status_code == 403      # the key can't be passed on from a phone


def test_another_key(host, guest):
    import soundfile as sf
    pipeline = sys.modules["pipeline"]
    pipeline.prepare_tools()
    got = guest.get(f"/media/{DEMO}/instrumental_-3.flac")
    folder = pipeline.SONGS / DEMO
    was, now = sf.read(folder / "instrumental.flac")[0][:, 0], sf.read(folder / "instrumental_-3.flac")[0][:, 0]
    assert got.status_code == 200 and abs(len(was) - len(now)) < 50
    top = lambda x: np.argmax(np.abs(np.fft.rfft(x)))
    low = [top(sf.read(folder / f)[0][:, 0]) for f in ("instrumental.flac", "instrumental_-3.flac")]
    assert abs(low[1] / low[0] - 2 ** (-3 / 12)) < .02
    for bad in ("instrumental_-9.flac", "instrumental_+0.flac", "video_+1.flac"):
        assert guest.get(f"/media/{DEMO}/{bad}").status_code == 404
    guest.get(f"/media/{DEMO}/instrumental_%2B1.flac"), guest.get(f"/media/{DEMO}/instrumental_%2B2.flac")
    assert len(list(folder.glob("instrumental_*.flac"))) == 2
    assert host.put(f"/api/songs/{DEMO}/key", json={"key": -3}).json()["key"] == -3
    assert host.get(f"/api/songs/{DEMO}").json()["key"] == -3
    host.post(f"/api/songs/{DEMO}/sung", json={})
    assert host.get("/api/songs").json()["songs"][0]["sung"] == 1
    assert guest.post(f"/api/songs/{DEMO}/sung", json={}).status_code == 403


def test_playing_along(host, guest, monkeypatch):
    import soundfile as sf
    module, pipeline = sys.modules["app"], sys.modules["pipeline"]
    pipeline.prepare_tools()
    folder, url = pipeline.SONGS / DEMO, f"/api/songs/{DEMO}/parts"
    module.show.clear()
    before = {f.name: f.read_bytes() for f in folder.glob("*.*")}
    assert host.get(f"/api/songs/{DEMO}").json()["parts"] is False and host.get(url).json() == {"ready": False, "stage": None}
    assert guest.post(url, json={}).status_code == 403
    assert guest.get(f"/media/{DEMO}/rest_%2B0.flac").status_code == guest.get(f"/api/songs/{DEMO}/notes").status_code == 404
    waiting = module.todo.qsize()
    assert host.post(url, json={}).json()["stage"] == host.post(url, json={}).json()["stage"] == "queued"
    assert module.todo.qsize() == waiting + 1      # asking twice is the same as asking once
    assert host.delete(f"/api/songs/{DEMO}").status_code == 409

    def pretend(wav, out, model, names):      # every part is a quarter of the music
        music, rate = sf.read(folder / "instrumental.flac")
        assert np.abs(sf.read(wav)[0]).max() <= 1
        for n in names:
            sf.write(out / f"{n}.wav", music * .125, rate, subtype="FLOAT")
    monkeypatch.setattr(pipeline, "separate", pretend)
    monkeypatch.setattr(pipeline.notes, "load_model", lambda folder: None)
    monkeypatch.setattr(pipeline.notes, "keys", lambda model, mono: np.zeros((1000, 88)))
    stages = []
    pipeline.split(DEMO, stages.append)
    module.splits.clear()
    assert stages == ["parts", "notes"]
    assert {f.name: f.read_bytes() for f in folder.glob("*.*") if f.name in before} == before and not (folder / "parts").exists()
    assert host.get(url).json()["ready"] and host.get(f"/api/songs/{DEMO}").json()["parts"]
    found = guest.get(f"/api/songs/{DEMO}/notes").json()
    assert found["drums"]["kick"] and found["chords"] == found["voice"] == []
    assert guest.get(f"/media/{DEMO}/rest_%2B0.flac").status_code == guest.get(f"/media/{DEMO}/drums.flac").status_code == 200
    read = lambda n: sf.read(folder / n)[0]
    assert np.abs(read("rest_+0.flac") + read("drums.flac") + read("guitar.flac") - read("instrumental.flac")).max() < 1e-3
    assert guest.get(f"/media/{DEMO}/rest_-2@50.flac").status_code == guest.get(f"/media/{DEMO}/vocals_%2B0@50.flac").status_code == 200
    assert 0 <= 2 * len(read("instrumental.flac")) - len(read("rest_-2@50.flac")) < 4410      # a blink is missing at the end
    other = pipeline.SONGS / "another"
    other.mkdir()
    for name in ("vocals_+0@70.flac", "vocals_+2.flac", "drums_+0@70.flac"):
        (other / name).touch()
    assert guest.get(f"/media/{DEMO}/vocals_%2B0@60.flac").status_code == 200      # slow copies are kept for one song only
    assert sorted(f.name for f in other.iterdir()) == ["drums_+0@70.flac", "vocals_+2.flac"]
    for f in other.iterdir():
        f.unlink()
    other.rmdir()
    for bad in ("drums_%2B0.flac", "bass.flac", "parts_%2B0.flac", "rest_%2B9.flac", "rest_%2B0@55.flac", "rest_%2B0@40.flac"):
        assert guest.get(f"/media/{DEMO}/{bad}").status_code == 404


def test_a_failed_split_keeps_the_song(host, monkeypatch):
    module, pipeline = sys.modules["app"], sys.modules["pipeline"]

    class Broken:
        def prepare(self, vid, report, what):
            raise pipeline.Problem("no luck") if what == "split" else SystemExit

        def close(self): pass
    job = {"stage": "queued", "error": None, "since": 0}
    waiting = __import__("queue").Queue()
    waiting.put(("split", DEMO)), waiting.put(("process", "stop"))
    monkeypatch.setattr(module, "todo", waiting)
    monkeypatch.setattr(module, "splits", {DEMO: job})
    monkeypatch.setattr(module, "jobs", {"stop": {"stage": "queued"}})
    monkeypatch.setattr(module.work, "Helper", Broken)
    with pytest.raises(SystemExit):
        module.worker()
    assert host.get(f"/api/songs/{DEMO}/parts").json()["error"] == "no luck"
    assert host.get(f"/api/songs/{DEMO}").status_code == 200 and (pipeline.SONGS / DEMO / "vocals.flac").exists()


def test_other_devices_are_let_in_and_out(app):
    import asyncio
    import threading
    import time
    import urllib.error
    import urllib.request
    module = sys.modules["app"]
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        port = s.getsockname()[1]
    module.server = server = module.Server(port)
    thread = threading.Thread(target=lambda: asyncio.run(server.serve()), daemon=True)
    thread.start()

    def ask(host, path="party", **body):
        r = urllib.request.Request(f"http://{host}:{port}/api/{path}", json.dumps(body).encode() if body else None,
                                   {"Content-Type": "application/json"}, method="PUT" if body else "GET")
        return json.load(urllib.request.urlopen(r, timeout=5))
    try:
        while not server.started:
            time.sleep(.05)
        home = module.network_address()
        assert ask("127.0.0.1")["address"] is None
        with pytest.raises(OSError):
            ask(home)
        for _ in range(2):      # again and again
            assert ask("127.0.0.1", "network", lan=True) == {"address": f"http://{home}:{port}"}
            assert ask("127.0.0.1", "network", lan=True)["address"]      # twice is no harm
            assert ask(home)["url"] == f"http://{home}:{port}/remote" and module.pipeline.settings()["lan"] is True
            with pytest.raises(urllib.error.HTTPError, match="403"):      # only this PC may decide
                ask(home, "network", lan=False)
            assert ask("127.0.0.1", "network", lan=False) == {"address": None} and module.pipeline.settings()["lan"] is False
            with pytest.raises(OSError):
                ask(home)
    finally:
        server.should_exit = True
        thread.join(10)
        module.server = None
