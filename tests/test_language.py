"""Every text the app shows needs a translation."""
import json
import re
from html.parser import HTMLParser
from pathlib import Path

import pytest

ROOT = Path(__file__).parent.parent
STATIC = ROOT / "static"
GERMAN = json.loads((STATIC / "de.json").read_text("utf8"))
IGNORE = {"−", "+", "0", "0:00", "0.0 s", "0 ms", "Karaoke Anything"}


class Texts(HTMLParser):
    def __init__(self):
        super().__init__()
        self.found, self.tag = set(), ""

    def handle_starttag(self, tag, attrs):
        self.tag = tag
        self.found |= {v for k, v in attrs if k in ("aria-label", "placeholder")}

    def handle_data(self, data):
        if self.tag not in ("script", "style") and data.strip():
            self.found.add(data.strip())


@pytest.mark.parametrize("page", ["index.html", "remote.html"])
def test_pages(page):
    p = Texts()
    p.feed((STATIC / page).read_text("utf8"))
    assert len(p.found) > 5 and p.found - IGNORE - set(GERMAN) == set()


@pytest.mark.parametrize("page", ["app.js", "remote.js", "upload.js", "jobs.js", "songbook.js", "use.js", "notes.js", "kit.js"])
def test_scripts(page):
    code = (STATIC / page).read_text("utf8")
    texts = set(re.findall(r'\bt\("(.+?)"[,)]', code))
    if page == "app.js":
        texts |= set(re.findall(r'"(.+?)"', code.split("VERDICTS = [")[1].split("];")[0]))
        assert len(texts) > 30
    if page == "jobs.js":
        texts |= set(re.findall(r': "(.+?)"', code.split("STAGES = {")[1].split("};")[0]))
        assert len(texts) > 8
    assert texts and texts - set(GERMAN) == set()


@pytest.mark.parametrize("file", ["app.py", "pipeline.py", "align.py"])
def test_server_messages(file):
    code = (ROOT / file).read_text("utf8")
    texts = re.findall(r'(?:Problem|ValueError)\(f?"(.+?)"\)|HTTPException\(\d+, "(.+?)"\)|return "([A-Z].+?[.:] ?)"', code)
    texts = {re.sub(r"\{.+?\}", "{0}", next(filter(None, t))) for t in texts}
    texts = {t + "{0}" if t.endswith(": ") else t for t in texts}
    assert texts and texts - set(GERMAN) == set()


LANGUAGES = json.loads("[" + re.search(r"const LANGUAGES = \[(.*?)\]", (STATIC / "i18n.js").read_text("utf8"))[1] + "]")


@pytest.mark.parametrize("code", LANGUAGES[1:])
def test_every_language_is_complete(code):
    texts = json.loads((STATIC / f"{code}.json").read_text("utf8"))
    assert set(texts) == set(GERMAN) and all(texts.values())
    for english, other in texts.items():
        assert sorted(re.findall(r"\{\d\}", english)) == sorted(re.findall(r"\{\d\}", other)), english
