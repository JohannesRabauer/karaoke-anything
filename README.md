# Karaoke Anything

**Drop in a song or music video. Two or three minutes later, sing along to it.** The singer is gone, the lyrics light
up letter by letter, and a choir of cats lip-syncs to the voice that was removed. You can also take over the drums or the
guitar, and learn them from their notes. It all runs on your own PC.

![A choir of cats, a disco, a comic page and a singing planet perform a song while its lyrics light up](docs/preview.gif)

[**Download for Windows**](https://github.com/JohannesRabauer/karaoke-anything/releases/latest/download/Karaoke-Anything.exe) ·
[**Try the show in your browser**](https://johannesrabauer.github.io/karaoke-anything/) ·
[![CI](https://github.com/JohannesRabauer/karaoke-anything/actions/workflows/ci.yml/badge.svg)](https://github.com/JohannesRabauer/karaoke-anything/actions/workflows/ci.yml)

## Start singing

1. Download [Karaoke-Anything.exe](https://github.com/JohannesRabauer/karaoke-anything/releases/latest/download/Karaoke-Anything.exe).
2. Double-click it. Windows may warn about an unknown publisher, because the file isn't signed: choose *More info*,
   then *Run anyway*.
3. Your browser opens. Choose your music files or videos, or drag them onto the page.

MP3, M4A, FLAC, WAV, OGG, MP4, MKV, WebM and other common formats work. If the file is a video, it plays behind the
lyrics. Copy-protected files can't be opened.

You don't need to install anything first. The first start downloads about 3 GB of software, and the first song
another 5 GB of AI models. After that, a 4-minute song takes 2 to 3 minutes on an RTX 3060 laptop, and
songs in the songbook open right away.

**You need:** Windows 10 or 11, about 15 GB of free disk space, and an NVIDIA graphics card with 6 GB of memory.

**Without an NVIDIA card** it works too, but takes far longer. We measured the same 4-minute song twice on one laptop:

| | RTX 3060 | Processor only (Ryzen 7 5800H) |
|---|---|---|
| Remove the voice | 1:11 min | 63 min |
| Recognise and time the lyrics | 0:49 min | 2:24 min |
| **Whole song** | **2 min** | **66 min** |

Plan about 6 GB of free memory for it. The processor also uses a smaller speech model, which made about 40% more
mistakes in that song's lyrics. *Fix lyrics* lets you correct them.

## The show

| | |
|---|---|
| ![Five cats on a stage](docs/cats.jpg) **Cat choir.** Their mouths follow the original singer. | ![Mirror ball over a lit dance floor](docs/disco.jpg) **Disco.** The dance floor changes with the beat. |
| ![Comic rays with a speech burst](docs/comic.jpg) **Comic.** BAM! on every fourth beat. | ![A singing planet with rings](docs/space.jpg) **Space opera.** Watch for the astronaut cat. |

Or keep the original music video, dimmed if you like. If a video is only a still picture, or there is none, one of the
stages above steps in by itself, and as soon as the pictures move, the video is back. Each stage goes with any lyric style:

- **Fill** colours the words letter by letter
- **Ball** has a singing ball that bounces from word to word
- **Pop** lifts the current word
- **Hop** makes every letter jump as you sing it
- **Slam** crashes each word into the line

A crowd waves to the beat, and a final verdict awaits at the end of the song. The *Original voice* slider brings the
singer back quietly when you need help, and *Fix lyrics* swaps or edits the text and re-times it in seconds.

| Key | |
|---|---|
| Space | play or pause |
| ← → | jump 5 seconds |
| S, L | next stage, next lyric style |
| X | surprise me |
| C | confetti |
| N | skip to the next song |
| +, − | higher or lower key |
| R | while learning: start and end of the part to repeat |
| , . | while learning: slower, faster |
| F, Esc | full screen, back to the songbook |

**Too high for you?** *Show* → *Key* moves the song up or down by up to six semitones, at the same speed. The song goes
on in the old key until the new one is ready, which takes 10 to 15 seconds. The app remembers the key for each song.

*New, and not in the Windows download 1.2.4 yet: to play or learn drums and guitar, [run the app from source](#run-from-source).*

**Want to play instead of sing?** Under *Perform*, tick what you do yourself: singing, drums, guitar, or several of them.
The song plays the rest. A slider for each part brings the original back quietly when you need help.

**Want to learn a part first?** *Learn* shows what to play or sing, moving towards a yellow line:

- **Drums:** cymbals, toms, snare and kick, each on a line of its own
- **Guitar:** the chords with their fingering, and which ones come next
- **Singing:** how high and how long each note is

*My drum kit* shows your own kit instead of the four lines. *Arrange* lets you drag each drum to where yours stands and
leave out what you don't have. The notes then fall onto the drum to hit. Which cymbal or which tom it is, is a guess.

Slow the song down to 50 % without changing its key, and repeat a difficult part until it works. Keys: R sets the start
and the end of the repeated part, comma and full stop change the speed. A new speed takes
a few seconds to get ready. The first one after a change of the key takes about half a minute.

The notes are written down by ear, with some mistakes. Kick and snare are the most reliable, toms the least. Only major
and minor chords are recognised, so songs made of riffs show few useful ones. There is no tablature, because single
guitar notes came out too unreliable.

The first time you play drums or guitar or learn a song, the app takes it apart. That took about 2 minutes for a song of
4:20 on an RTX 3060 laptop. Each song then needs about 50 MB more, and about 200 MB while you practise it slowly. The
very first time also downloads AI models of about 1.1 GB.

**A line comes too early or too late?** *Fix lyrics* lists the lines the app is unsure about. Click one, and tap the
space bar whenever a line begins.

On a phone, the full screen button turns the stage to landscape, on iPhones too. Tap the stage to show or hide the
controls.

**Sound and picture don't match?** The player follows the delay your browser reports, but it can't see the delay of a
TV or of some Bluetooth speakers. Press *Show*, then *Test* next to *Speaker delay*, and adjust until the beep comes
when the ball lands. Each device remembers its own setting. *Lyrics timing* shifts only the lyrics, for one song.

The app speaks English, Chinese, Hindi, Spanish, Arabic, French and German. Each device follows the language of its
browser, or the one chosen at the top of the page. Native speakers have not checked the newer translations yet, so
corrections are welcome. To add another language, translate
[`static/de.json`](static/de.json) and list it in `static/i18n.js`.

## Party mode

<img src="docs/remote.jpg" alt="Phone page with the queue, a file picker and emoji buttons" width="220" align="right">

**As a home server:** tick *Let other devices in this network use the app* on the home page. It then shows the address to
open on your other PCs, tablets and TVs, and a QR code for phones. You can untick it at any time, and the app remembers it
for the next start. From source, `start-party.bat` always starts it that way, and the `.exe` asks.

Guests scan it to pick songs, add their own from their phones, and throw emojis on stage. They need no app, just a browser.

*Sing along on this phone* shows the picture and the lyrics on their phone too, in time with the main screen; the sound
stays on the main screen. A TV, tablet or PC can open the player too. Browsers from about 2018 on work.

Everybody gets a turn before anybody gets a second one, and votes decide between songs of the same round. Songs can be
picked while they are still being prepared. Between two songs there is a short break with the applause from the phones,
and the next song is already loaded.

*Remote control for me* on the home page shows a second code, for your own phone only. With it you can pause, skip, and
change the volume and key from the sofa.

Guests can only remove their own picks, and can't change lyrics. There is no password, so use this on your home network only.

**The phone can't connect?** Set your Wi-Fi to *Private network* in the Windows settings, and allow Python when the
firewall asks. If it doesn't ask, run this in PowerShell as administrator:

```powershell
New-NetFirewallRule -DisplayName "Karaoke" -Direction Inbound -Protocol TCP -LocalPort 8765 -Profile Private -Action Allow
```

<br clear="right">

## How it works

| Step | Tool |
|---|---|
| Read music and video files | [FFmpeg](https://ffmpeg.org) |
| Split voice and music | BS-Roformer, through [audio-separator](https://github.com/nomadkaraoke/python-audio-separator) |
| Take out drums or guitar | BS-Roformer SW, a model for six instruments, also through audio-separator |
| Write down the drums | MDX23C DrumSep, which splits them into single drums, and [`notes.py`](notes.py), which finds the strokes |
| Write down chords and melody | Spotify's [Basic Pitch](https://github.com/spotify/basic-pitch) and [`notes.py`](notes.py) |
| Hear what is sung | Whisper large-v3, through [faster-whisper](https://github.com/SYSTRAN/faster-whisper) |
| Look up lyrics, if you turn it on | [LRCLIB](https://lrclib.net), picking the version that best matches what was heard |
| Time every letter | Meta's MMS acoustic model and a Viterbi search in [`align.py`](align.py) |

By default the lyrics are written down by ear, with some mistakes. *Fix lyrics* lets you correct or paste them. You can
also turn on looking them up at LRCLIB, a community database. Published line times rarely fit a music video with a
longer intro or an extra scene, so the app follows that shift along the song.

The words may differ as well: a video can have one more chorus or a verse less than the album version. Wherever the
published lyrics and the words heard disagree, the app checks which of them suits the sound. It adds what is missing and
takes out what is not sung. In a close call the published words stay.

**How exact is the timing?** Checked against the hand-made word timings of
[JamendoLyrics](https://github.com/f90/jamendolyrics) on a handful of English and German songs: on clearly sung ones,
the typical word starts within 25 to 45 ms of the human annotation, on a hard rock track within 150 ms.

English and German are tested. Other languages should work, since the models know many more.

## Run from source

Install [uv](https://docs.astral.sh/uv/), then:

```powershell
git clone https://github.com/JohannesRabauer/karaoke-anything
cd karaoke-anything
.\start.bat
```

On Linux use `./start.sh`. The automated tests run there, but nobody has made a song on it yet.

To look at the player without a graphics card, run `uv run python tools/make_demo.py` first. It adds a
short demo song.

| File | |
|---|---|
| `app.py` | web server, song queue, party mode |
| `pipeline.py` | the steps from file to finished song |
| `lyrics.py` | lyrics search and matching |
| `align.py` | word and letter timing |
| `mend.py` | corrects published lyrics where the recording differs from them |
| `turns.py` | who sings what next |
| `notes.py` | writes down drums, chords and melody |
| `beats.py` | finds the beats the crowd waves to |
| `work.py` | prepares songs in a program of its own, which gives its memory back when it is done |
| `picture.py` | finds videos that are only a still picture |
| `launcher/` | the Windows program, which unpacks and starts all of this |
| `site/` | the [website](https://johannesrabauer.github.io/karaoke-anything/) |
| `static/old/` | the same pages converted for older browsers, such as those in TVs. Made by `tools/old/build.cjs`, so run that after a change in `static/` |
| `static/` | the web pages; `show.js` draws the stages, `words.js` the lyrics, `sync.js` keeps picture and sound together, `notes.js` and `kit.js` draw the notes to learn |

Tests: `uv run --group dev pytest`. Pushing a tag such as `v1.2.5` that matches the version in `pyproject.toml`
builds the `.exe` and a zip, starts both on a clean Windows machine, and publishes the release. `bash tools/build_exe.sh`
builds them on your own PC and needs [Go](https://go.dev).

## Good to know

- The `.exe` unpacks itself to `%LOCALAPPDATA%\Karaoke Anything`. Songs, models and the Python environment are kept in `%USERPROFILE%\.karaoke`. Set `KARAOKE_HOME` to move them.
  Whisper and the acoustic model are in `%USERPROFILE%\.cache`.
- Audio is processed on your PC and never leaves it. Only if you turn on the lyrics lookup, or search in *Fix lyrics*,
  artist and title are sent to LRCLIB.
- **Use music you are allowed to use.** Songs, videos and lyrics belong to their owners. Singing at home with your own
  files is what this app is for. Singing in public, or sharing or uploading the results, usually needs a licence.
- This project contains no music and no commercial lyrics. It doesn't download music and doesn't remove copy protection.

## Licence

The code is under the [MIT licence](LICENSE). The parts it downloads on first use have their own terms:

- **Voice separation:** a model from the [Ultimate Vocal Remover](https://github.com/Anjok07/ultimatevocalremovergui)
  community, through [audio-separator](https://github.com/nomadkaraoke/python-audio-separator) (MIT). Thanks to
  Anjok07, aufr33 and everyone who trains and shares these models.
- **Drums and guitar:** the BS-Roformer SW model shared by jarredou, and the MDX23C DrumSep model by aufr33 and jarredou.
  The licence of the first is not clear: copies of it name different ones. I found none stated for the second. They are
  only downloaded when you play drums or guitar, or use *Learn*.
- **Chords and melody:** Basic Pitch by Spotify (Apache 2.0).
- **Speech recognition:** Whisper by OpenAI (MIT).
- **Word timing:** Meta's MMS model, for **non-commercial use only** (CC BY-NC 4.0). So don't use this app commercially
  as it is.

The [Bricolage Grotesque](static/bricolage-OFL.txt) font is under the Open Font License. The Windows download includes
[uv](https://github.com/astral-sh/uv) by Astral, under the MIT licence.
