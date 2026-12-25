import importlib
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
        for name in ("pipeline", "make_demo", "app"):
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
    for path in ("/", "/remote", "/app.js", "/show.js", "/sync.js", "/upload.js", "/style.css"):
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


def test_guests_can_queue_but_not_remove(guest, host):
    assert guest.post("/api/next", json={"id": DEMO}).json()[0]["id"] == DEMO
    guest.post("/api/next", json={"id": DEMO})
    assert len(guest.get("/api/party").json()["next"]) == 1
    assert guest.delete(f"/api/next/{DEMO}").status_code == 403
    assert guest.delete(f"/api/songs/{DEMO}").status_code == 403
    assert guest.put(f"/api/songs/{DEMO}/lyrics", json={"text": "x"}).status_code == 403
    assert host.post("/api/next/take").json()["id"] == DEMO
    assert host.post("/api/next/take").json() == {}


def test_reactions(guest):
    assert guest.post("/api/react", json={"emoji": "🔥"}).status_code == 200
    assert guest.post("/api/react", json={"emoji": "<b>"}).status_code == 400
