import { Ears, Party, SCENES } from "./show.js";
import { light, Picture, SharedClock, SoundClock } from "./sync.js";
import { remaining, showJobs } from "./jobs.js";
import { Words } from "./words.js";
import { uploads } from "./upload.js";
import { Songbook, card, clock, el, entry, iconButton, name, people, singer } from "./songbook.js";
import { Taps } from "./taps.js";
import { Use } from "./use.js";
import { Notes } from "./notes.js";
import { Kit } from "./kit.js";
import { chooseLanguage, lang, message, t, translatePage } from "./i18n.js";

translatePage();
chooseLanguage(document.querySelector("#speak select"));

const $ = s => document.querySelector(s);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

async function api(path, method = "GET", body) {
  let r;
  try {
    r = await fetch("/api/" + path, { method, headers: body ? { "Content-Type": "application/json" } : {}, body: body && JSON.stringify(body) });
  } catch { throw new Error(t("The karaoke server isn't running. Start it again and reload.")); }
  const d = await r.json().catch(() => null);
  if (!r.ok) throw new Error(typeof d?.detail === "string" ? message(d.detail) : t("Something went wrong."));
  return d;
}

/* ---------- home ---------- */
let timer;
const who = singer($("#singer"));
const book = new Songbook($("#tools"), songs => {
  const now = JSON.stringify([songs, nextUp.map(s => [s.id, s.singers]), who()]);
  if (now === book.drawn) return;
  book.drawn = now;
  $("#songs").replaceChildren(...songs.map(s => {
    const at = nextUp.findIndex(n => n.id === s.id), joins = at >= 0 && who() && !nextUp[at].singers.includes(who());
    return card(s, "#" + s.id, clock(s.duration), book.star(s),
      el("button", { className: "pick", textContent: at < 0 ? t("Queue") : joins ? t("Join in") : t("No. {0}", at + 1), disabled: at >= 0 && !joins, onclick: () => api("next", "POST", { id: s.id, singer: who() }).catch(sorry) }),
      iconButton("remove", t("Remove"), async () => { if (confirm(t("Remove “{0}” from your songbook?", name(s)))) { await api("songs/" + s.id, "DELETE").catch(sorry); refresh(); } }, "drop-it"));
  }));
});
$("#singer").addEventListener("change", () => book.show());

const sorry = e => { $("#add-error").className = ""; $("#add-error").textContent = e.message; };

async function refresh() {
  clearTimeout(timer);
  let d;
  try { d = await api("songs"); } catch (e) { $("#add-error").textContent = e.message; timer = setTimeout(refresh, 4000); return; }
  showJobs($("#jobs"), d.jobs, async id => { await api("songs/" + id, "DELETE").catch(sorry); refresh(); });
  $("#book").hidden = !d.songs.length;
  book.set(d.songs);
  if (d.jobs.some(j => j.stage !== "failed")) timer = setTimeout(refresh, 1000);
}

uploads($("#add"), (text, calm) => { $("#add-error").textContent = text; $("#add-error").className = calm ? "calm" : ""; }, d => {
  if (d.ready && stage.hidden) location.hash = d.id; else refresh();      // a new song goes into the songbook and waits there
});
// Looking up lyrics is this PC's choice, so guests don't see the switch.
api("settings").then(s => {
  $("#online input").checked = s.online;
  $("#online").hidden = !["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
}, () => { });
$("#online input").onchange = e => api("settings", "PUT", { online: e.target.checked }).catch(err => { e.target.checked = !e.target.checked; $("#add-error").textContent = err.message; });

/* ---------- player ---------- */
const stage = $("#stage"), video = $("#video"), words = new Words({ root: $("#lyrics"), box: $("#lines"), ball: $("#ball"), count: $("#count") });
const save = (k, v) => localStorage.setItem("karaoke." + k, v);
const load = (k, d) => localStorage.getItem("karaoke." + k) ?? d;
/* What is wished for the song on stage: its key, its speed in percent, and whether its instruments are played one by one.
   What is played is in song.key, song.speed and song.apart, since the server needs a while for a new sound. */
let key = 0, speed = 100, apart = false, singers = [];
let rate = 1, loop = null;      // how fast the song goes right now, and what is repeated: {from, to} in seconds
let ctx, gains, song = null, buffers = null, sources = [], playing = false, startedAt = 0, position = 0, nudge = 0, frame, ears, heard, turn = 0;
const use = new Use([$("#use"), $("#doing-what")], used), kit = new Kit($("#notes"), $("#arrange")), notes = new Notes($("#notes"), kit);
const party = new Party($("#party")), scene = $("#scene"), pen2d = scene.getContext("2d");
/* Where the video is only a still picture, or there is none, a stage of the show steps in. Which one depends on the song.
   As soon as the pictures move again, the video is back. Somebody who picks the video during such a part gets to see it. */
const filmed = b => b === "video" || b === "dim";
let wished = "video", insists = false;
function setStage(at) {
  let back = use.learning ? "plain" : wished;
  if (song && filmed(back) && !insists && (!song.video || (song.still || []).some(([a, b]) => at >= a && at < b))) {
    const all = Object.keys(SCENES);
    back = all[[...song.id].reduce((n, c) => n + c.charCodeAt(0), 0) % all.length];
  }
  if (stage.dataset.back === back) return false;
  stage.dataset.back = back; words.refresh();
  return true;
}
const usesVideo = () => song?.video && filmed(stage.dataset.back);

function audio() {
  if (ctx) return;
  if (navigator.audioSession) navigator.audioSession.type = "playback";     // iPhone: play even when set to silent
  ctx = new AudioContext({ latencyHint: "playback" });
  heard = new SoundClock(ctx);
  setDelay(+load("delay", 0));
  gains = { instrumental: ctx.createGain(), vocals: ctx.createGain(), drums: ctx.createGain(), guitar: ctx.createGain() };
  ears = new Ears(ctx);
  for (const g of Object.values(gains)) g.connect(ctx.destination);
  levels();
}
function levels() {
  if (!gains) return;
  const music = +$("#music").value;
  gains.instrumental.gain.value = music; gains.vocals.gain.value = +$("#voice").value;
  for (const p of ["drums", "guitar"]) gains[p].gain.value = use.has(p) ? +$("#" + p).value : music;
}
// What the audience hears at a moment, including the delay of the speakers. While a start is being prepared, time stands still.
const now = (ms) => playing && startedAt !== null ? clamp((heard.heard(ms) - startedAt) * rate, position, song.duration) : position;
const picture = new Picture(video, ms => playing && startedAt !== null ? (heard.heard(ms) - startedAt) * rate : position, () => lighten());
function lighten() {      // this device can't keep up with the full picture
  if (!song?.small || video.src.endsWith(song.small)) return;
  try { localStorage.setItem("karaoke.light", 1); } catch { }
  video.src = `/media/${song.id}/${song.small}`;
}

function halt() {
  for (const s of sources) { s.onended = null; try { s.stop(); } catch { } }
  sources = [];
}
async function play(from = position) {
  if (!buffers) return;
  if (!$("#synctest").hidden) check(false);
  const me = ++turn;
  halt();
  if (from >= song.duration - .3) from = 0;
  position = from; startedAt = null; playing = true; setStage(from);
  $("#big-play").hidden = $("#finale").hidden = true; stage.classList.remove("over");
  icon(); wake();
  await Promise.all([ctx.resume(), usesVideo() && picture.cue(from)]);
  if (me !== turn || !buffers) return;
  heard.reset();
  const at = ctx.currentTime + .08;
  rate = song.speed / 100; startedAt = at - from / rate;
  sound(at);
  share(true); setTimeout(fetchAhead, 3000);
  // Let the picture roll when the first sound leaves the speakers, not when it is sent there.
  if (usesVideo()) setTimeout(() => me === turn && picture.roll(), Math.max(0, (at - heard.heard()) * 1000 - 30));
}
/** Lets the music begin at a moment of the audio clock, where the song will be by then. */
function sound(at) {
  sources = Object.keys(gains).filter(k => buffers[k]).map(k => {
    const s = ctx.createBufferSource();
    s.buffer = buffers[k]; s.connect(gains[k]); s.connect(k === "vocals" ? ears.voice : ears.music); s.start(at, at - startedAt);
    return s;
  });
  sources[0].onended = finish;
}
/* The key. The server makes the song in another key within seconds. Until then it goes on in the old one, and then
   changes without a break. */
/* Speed and single instruments work the same way. */
const signed = n => (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n);
let keyTimer, keyTurn = 0;
function showKey(text = "") { $("#key output").textContent = signed(key); $("#key small").textContent = text; }
function setKey(k) {
  if (!song || !buffers) return;
  key = clamp(k, -6, 6); showKey(t("Changing the key…")); share();
  change(500);      // several presses in a row are one change
}
/** Goes on with the sound that `key`, `speed` and `apart` ask for, as soon as it is there. */
function change(wait) {
  clearTimeout(keyTimer);
  const me = ++keyTurn, s = song, want = { key, speed, apart };
  keyTimer = setTimeout(async () => {
    try {
      const next = await decoded(sounds(s.id, want.key, want.apart, want.speed));
      if (me !== keyTurn || song !== s) return;
      const tuned = s.key !== want.key, at = ctx.currentTime + .1;
      buffers = next; Object.assign(s, want); mixer();
      if (playing && startedAt !== null && (at - startedAt) * rate < s.duration - .5) {
        const there = (at - startedAt) * rate;
        for (const old of sources) { old.onended = null; old.stop(at); }
        rate = s.speed / 100; startedAt = at - there / rate;
        sound(at);
      }
      showKey(); showSpeed(); busy(); share();
      if (tuned) api(`songs/${s.id}/key`, "PUT", { key: want.key }).catch(() => { });
    } catch (e) {
      if (me !== keyTurn || song !== s) return;
      const tuning = key !== s.key;
      ({ key, speed, apart } = s); showKey(tuning ? e.message : ""); showSpeed(); busy(tuning ? "" : e.message); share();
    }
  }, wait);
}
const busy = (text = "") => { $("#busy").textContent = text; };
/** The sliders that suit what is played. A part that somebody does is quiet, one that is learned can be heard. */
const memory = id => id === "music" ? id : use.learning ? "learn." + id : use.has(id) ? id : "along." + id;
function mixer() {
  for (const id of ["music", "voice", "drums", "guitar"]) $("#" + id).value = load(memory(id), id !== "music" && !use.learning && use.has(id) ? 0 : 1);
  for (const p of ["drums", "guitar"]) $(`#${p}-vol`).hidden = !(song?.apart && use.has(p));
  levels();
}
/** Gets what the chosen use needs: the single instruments, and the notes for learning. The song goes on meanwhile. */
let suits = 0;
async function suit() {
  const me = ++suits, s = song, gone = () => me !== suits || song !== s;
  if (!s || !buffers) return;
  notes.set(s.notes);
  if (!use.apart || s.apart && (!use.learning || s.notes)) { if (speed === s.speed) busy(); return; }
  busy(t("Loading the song…"));
  try {
    for (let d = s.parts ? null : await api(`songs/${s.id}/parts`, "POST", {}); d && !d.ready; d = await api(`songs/${s.id}/parts`)) {
      if (gone()) return;
      if (d.stage === "failed") throw new Error(message(d.error));
      if (!d.stage) throw new Error(t("Something went wrong."));
      busy([d.stage === "queued" ? t("Waiting for its turn") : d.stage === "notes" ? t("Writing down the notes") : t("Taking the instruments apart"), d.setup ? t("the first time also downloads AI models, about 1.1 GB") : d.left && d.stage !== "queued" ? remaining(d.left) : ""].filter(Boolean).join(" · "));
      await new Promise(r => setTimeout(r, 1000));
    }
    if (gone()) return;
    s.parts = true;
    if (use.learning && !s.notes) { busy(t("Loading the song…")); s.notes = await api(`songs/${s.id}/notes`); }
    if (gone()) return;
    notes.set(s.notes);
    if (s.apart) return speed === s.speed ? busy() : undefined;
    apart = true; change(0);
  } catch (e) { if (!gone()) busy(e.message); }
}
/** Called when somebody chose another use, here or on the home page. */
function used() {
  const learn = use.learning;
  stage.dataset.use = use.mode; $("#doing").textContent = use.summary;
  for (const id of ["backs", "styles", "crowds", "surprise", "skip", "fix"]) $("#" + id).hidden = learn;
  $("#practice").hidden = $("#notes").hidden = !learn;
  if (!learn) { loop = null; showLoop(); }
  showKit();
  mixer(); words.refresh();
  if (!song) return;
  setStage(now()); share(); wake();
  if (!learn && speed !== 100) { speed = 100; showSpeed(); change(0); }
  suit();
}

/* Practising: slower, and the same few bars again and again. */
function showSpeed() { $("#speed output").textContent = speed + " %"; }
function setSpeed(v) {
  if (!song || !buffers || !use.learning) return;
  speed = clamp(v, 50, 100); showSpeed(); busy(t("Changing the speed…")); change(300);
}
function showLoop() { $("#loop").textContent = !loop ? t("Repeat from here") : loop.to ? `${t("Stop repeating")} ${clock(loop.from)}–${clock(loop.to)}` : t("Repeat until here"); $("#loop").setAttribute("aria-pressed", !!loop?.to); }
function setLoop() {
  if (!song || !buffers || !use.learning) return;
  const at = now();
  if (!loop) loop = { from: at };
  else if (loop.to) loop = null;
  else if (at < loop.from) loop = { from: at, to: loop.from }; else loop.to = Math.max(at, loop.from + 1);
  showLoop();
  if (loop?.to) play(loop.from);
}
$("#speed").onclick = e => e.target.value && e.target.tagName === "BUTTON" && setSpeed(speed + +e.target.value);
$("#loop").onclick = setLoop;
function showKit() {
  const drums = use.learning && use.lesson === "drums";
  $("#kit").hidden = !drums; $("#kit").setAttribute("aria-pressed", kit.on); $("#arranging").hidden = !drums || !kit.on;
  if ($("#arranging").hidden) kit.arrange(false);
}
$("#kit").onclick = () => { kit.on = !kit.on; kit.keep(); showKit(); };
$("#arranging").onclick = () => { if (playing) pause(); kit.arrange(!kit.arranging); };
$("#key").onclick = e => e.target.value && e.target.tagName === "BUTTON" && setKey(key + +e.target.value);
function pause() {
  position = now(); playing = false; turn++;
  halt(); video.pause(); icon(); wake(); share();
}
function seek(t) {
  t = clamp(t, 0, song.duration);
  if (playing) play(t); else { position = t; if (song.video) video.currentTime = Math.max(0, t - picture.late); share(); }
}
const icon = () => { $("#play").innerHTML = `<svg viewBox="0 0 24 24"><path d="${playing ? "M6 4h4v16H6zM14 4h4v16h-4z" : "M7 4v16l13-8z"}"/></svg>`; };

/* What this screen plays is told to everybody, so that phones can show the same picture at the same moment. */
const shared = new SharedClock(), screenId = Math.random().toString(36).slice(2);
let mine = false, elsewhere = 0;      // whether this is the main screen, and until when another one is
const ready = shared.ask();
async function share(claim) {
  await ready;
  if (claim) mine = true;
  if (!mine || playing && startedAt === null || song && !buffers) return;      // nothing certain to tell yet
  const ms = performance.now(), at = playing ? (heard.heard(ms) - startedAt) * rate : position, on = stage.dataset;
  api("show", "PUT", { id: song && buffers && !use.learning ? song.id : null, screen: screenId, playing, position: Math.max(0, at), at: shared.at(ms) - Math.min(0, at), nudge, back: on.back, style: on.style, music: +$("#music").value, voice: +$("#voice").value, key, singers }).catch(() => { });
}
setInterval(() => { if (song) share(); }, 4000);
setInterval(() => shared.ask(2), 30000);
addEventListener("pagehide", () => { if (mine) fetch("/api/show", { method: "PUT", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: null, screen: screenId }) }); });

/* Loading. The two sound files are big, so say how far they are, and fetch the next song while this one plays. */
let nextUp = [], ahead = null;
async function download(url, progress) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(t("The audio of this song is missing. Remove it and add it again."));
  const total = +r.headers.get("Content-Length"), data = new Uint8Array(total), reader = r.body.getReader();
  for (let n = 0; ;) {
    const { done, value } = await reader.read();
    if (done) return data.buffer;
    data.set(value, n); n += value.length; progress(n, total);
  }
}
function sounds(id, key = 0, apart = false, speed = 100) {
  const names = apart ? ["rest", "vocals", "drums", "guitar"] : ["instrumental", "vocals"], other = `_${key < 0 ? "-" : "+"}${Math.abs(key)}${speed === 100 ? "" : "@" + speed}.flac`;
  const get = { id, key, apart, parts: {}, tell: () => { } }, end = n => key || speed !== 100 || n === "rest" ? other : ".flac";
  get.files = Promise.all(names.map(n => download(`/media/${id}/${n}${encodeURIComponent(end(n))}`, (now, all) => { get.parts[n] = [now, all]; get.tell(); })));
  get.files.catch(() => { });
  return get;
}
/** The sound, ready to play. Works on it only once. */
const decoded = get => get.ready ??= get.files.then(async files => { const [instrumental, vocals, drums, guitar] = await Promise.all(files.map(f => ctx.decodeAudioData(f))); return { instrumental, vocals, drums, guitar }; });
function loading(text, part) {
  $("#loading").hidden = text === null; $("#loading span").textContent = text;
  const bar = $("#loading progress"); bar.hidden = part === null;
  if (part === undefined) bar.removeAttribute("value"); else if (part !== null) bar.value = part;
}
function fetchAhead() {
  const s = nextUp.find(s => s.ready);
  const single = use.apart && !!s?.parts;
  if (!ctx || !s || !song || s.id === song.id || use.learning || ahead?.id === s.id && ahead.key === s.key && ahead.apart === single) return;
  const get = ahead = sounds(s.id, s.key, single);
  if (document.documentElement.classList.contains("old")) return;      // a TV may not have the memory for two unpacked songs
  decoded(get).catch(() => { if (ahead === get) ahead = null; });      // tried again when its turn comes
}

let openId = 0, taken = null;      // the queue's word on the song that is opened now
async function open(id) {
  const me = ++openId, begun = performance.now();
  close(true);
  clearTimeout(timer);
  $("#home").hidden = true; stage.hidden = false;
  $("#now").textContent = ""; loading(t("Loading the song…"));
  $("#big-play").hidden = true;
  try {
    const s = await api("songs/" + id);
    if (me !== openId) return;
    song = s; position = 0; insists = false; setStage(0); key = taken?.id === id ? taken.key : s.key; singers = taken?.id === id ? taken.singers : []; speed = 100; apart = use.apart && s.parts; Object.assign(song, { key, speed, apart }); taken = null; loop = null; showLoop(); showKey(); showSpeed(); busy(); mixer(); cheers = { good: 0, bad: 0 }; picture.late = s.late || 0;
    document.title = [s.artist, s.track].filter(Boolean).join(" – ");
    $("#now").textContent = [people(singers), document.title].filter(Boolean).join(": ");
    $("#seek").max = s.duration;
    setNudge(+load("nudge." + id, 0));
    if (s.video) video.src = `/media/${id}/${light(s)}`; else video.removeAttribute("src");
    audio();
    if (key) loading(t("Changing the key…"));
    const get = ahead?.id === id && ahead.key === key && ahead.apart === apart ? ahead : sounds(id, key, apart); ahead = null;
    (get.tell = () => {
      const p = Object.values(get.parts); if (me !== openId || p.length < 2) return;
      const [n, all] = p.reduce(([a, b], [c, d]) => [a + c, b + d]), left = (performance.now() - begun) / 1000 * (all / n - 1);
      if (n === all) loading(t("Almost there…")); else loading(t("Loading the song: {0} of {1} MB", Math.round(n / 1e6), Math.round(all / 1e6)) + (left > 2 ? " · " + t("{0} s left", Math.round(left)) : ""), n / all);
    })();
    const sound = await decoded(get).catch(() => me === openId && decoded(sounds(id, s.key, s.apart)));      // one more try, the Wi-Fi may have hiccuped
    if (me !== openId) return;
    buffers = sound;
    words.set(song.lyrics); ears.times = s.beats || [];
    loading(null, null);
    $("#big-play").hidden = false;
    icon(); wake(); tick();
    suit();
    if (use.learning) return;      // notes are looked at first, and then played
    if (!s.lyrics.lines.length) $("#fix").click();
    else if (ctx.state === "running" || navigator.userActivation?.hasBeenActive) play(0);
    if (performance.now() > elsewhere) share(true);
  } catch (e) { if (me === openId) loading(e.message, null); }
}
function close(another) {
  cancelAnimationFrame(frame);
  if (playing) pause();
  if (!$("#synctest").hidden) check(false);
  if (taps.on) taps.stop();
  rest(false); clearTimeout(keyTimer); keyTurn++; suits++; notes.set(null); loop = null; busy();
  halt(); playing = false; turn++; song = buffers = null;
  video.removeAttribute("src"); video.load();
  if (!another) share();
  stage.classList.remove("over"); $("#finale").hidden = true; $("#panel").hidden = true; $("#look").setAttribute("aria-expanded", false);
  words.clear();
}
function route() {
  const id = location.hash.slice(1);
  if (/^[\w-]{11}$/.test(id)) open(id);
  else { openId++; close(); stage.hidden = true; $("#home").hidden = false; document.title = "Karaoke Anything"; leaveFull(); refresh(); }
}

function tick() {
  if (!song || !buffers) return;
  frame = requestAnimationFrame(tick);
  if (playing) heard.sample();
  const t = now(performance.now() + 12);       // this drawing reaches the screen about one frame from now
  words.draw(t - nudge, stage.dataset.style);
  if (setStage(t)) share();
  if (use.learning) notes.draw(t, use.lesson, song.key, loop); else perform(t);
  if (playing && startedAt !== null && loop?.to && t >= loop.to) play(loop.from);
  if (document.activeElement !== $("#seek") || !dragging) $("#seek").value = t;
  $("#time").textContent = `${clock(t)} / ${clock(song.duration)}`;
  if (!usesVideo()) { if (!video.paused) video.pause(); }
  else if (playing && startedAt !== null && t > position + .5 && t < video.duration - .5) picture.follow();
}

/* ---------- show ---------- */
let lastFrame = 0, cheered = -1;
function perform(t) {
  const at = performance.now() / 1000, dt = Math.min(.1, at - lastFrame);
  lastFrame = at;
  const k = Math.min(1, 1600 / stage.clientWidth);
  for (const c of [scene, party.canvas]) { const w = Math.round(c.clientWidth * k), h = Math.round(c.clientHeight * k); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } }
  const m = ears.listen(t, dt), i = words.line;
  if (i >= 0) m.line = i;
  if (playing && i > 0 && words.up[i].count && t - nudge > song.lyrics.lines[i].start && cheered !== i) { cheered = i; if (crowd()) party.confetti(90); }
  if (scene.width) SCENES[stage.dataset.back]?.(pen2d, scene.width, scene.height, at, dt, m);
  party.frame(at, dt, m, crowd());
}
const crowd = () => stage.dataset.crowd === "on";
const VERDICTS = ["The neighbours have noticed.", "Somewhere, a dog is howling along.", "The shower wants its star back.", "Glass count: three broken. Respect.",
  "Your agent called. Then hung up. Then called again.", "The cats give you five out of five fish.", "That high note is now a protected landmark.", "Technically, that was singing.",
  "The microphone has asked for a day off.", "Louder than the original. That counts."];
let cheers = { good: 0, bad: 0 }, loudest = 0;      // what the guests threw on stage during this song
const roar = () => Math.min(1, Math.log2(1 + cheers.good) / 7);      // 127 cheers fill the bar
function judge() {
  const { good, bad } = cheers;
  $("#applause").hidden = !good && !bad;
  if (!good && !bad) return;
  $("#applause b").textContent = (good ? "👏 " + good : "") + (bad ? "  🍅 " + bad : "");
  $("#applause progress").value = roar();
  $("#verdict").textContent = bad > good ? t("Fresh tomatoes. Somebody is making pasta tonight.") : good > loudest && loudest ? t("The loudest applause tonight!")
    : good > 60 ? t("The roof is gone. Nobody misses it.") : good > 25 ? t("They want an encore.") : good > 8 ? t("The crowd is on your side.") : t("Polite applause. Your mother clapped twice.");
}
async function finish() {
  if (taps.on) return taps.save();
  if (use.learning) { if (loop?.to) return play(loop.from); pause(); position = 0; $("#big-play").hidden = false; return; }
  const { id } = song;
  pause(); position = 0;
  api(`songs/${id}/sung`, "POST", {}).catch(() => { });
  $("#finale h2").textContent = singers.length ? t("What a performance, {0}!", people(singers)) : t("What a performance!");
  $("#verdict").textContent = t(VERDICTS[Math.floor(Math.random() * VERDICTS.length)]);
  $("#finale").hidden = false; $("#panel").hidden = true; $("#look").setAttribute("aria-expanded", false);
  stage.classList.add("over"); judge();
  for (let i = 0; i < 3; i++) setTimeout(() => party.confetti(200), i * 500);
  ["👏", "🎉", "🎤", "❤️", "🔥", "👏", "🎉"].forEach((e, i) => setTimeout(() => party.emoji(e), i * 180));
  rest(true); guests();
}
/* The break between two songs: applause, and time to hand over the microphone. */
const BREAK = 20;
let resting = null;      // {left: seconds, or null if somebody asked to wait}
function rest(on) {
  if (resting) { clearInterval(resting.timer); loudest = Math.max(loudest, cheers.good); }
  resting = on ? { left: BREAK, timer: setInterval(() => {
    if (resting.left !== null && nextUp.some(s => s.ready) && --resting.left <= 0) return skip();
    count();
  }, 1000) } : null;
  if (on) count();
}
function count() {
  if (!resting) return;
  const s = nextUp.find(s => s.ready), first = s || nextUp[0];
  $("#upnext").hidden = !first; $("#wait").hidden = !s || resting.left === null;
  $("#next").textContent = s ? t("Start now") : t("Songbook");
  if (!first) return;
  $("#upnext strong").textContent = people(first.singers) || name(first);
  $("#upnext span").textContent = [people(first.singers) && name(first), !s ? t("still being prepared") : resting.left === null ? "" : t("starts in {0} s", resting.left)].filter(Boolean).join(" · ");
}
$("#wait").onclick = () => { resting.left = null; count(); };
$("#again").onclick = () => { rest(false); cheers = { good: 0, bad: 0 }; play(0); };
async function skip() {
  rest(false);
  const next = await api("next/take", "POST", {}).catch(() => ({}));
  taken = next.id ? next : null;
  if (next.id && use.learning) use.set({ mode: "perform" });      // the queue is for the stage
  if (next.id && next.id === location.hash.slice(1)) open(next.id); else location.hash = next.id || "";
}
$("#next").onclick = $("#skip").onclick = skip;
async function guests() {
  const p = await api("party").catch(() => null);
  if (!p) return;
  $("#join").hidden = !p.url;
  $("#network input").checked = !!p.address; $("#network div").hidden = !p.address;
  $("#address").textContent = ($("#address").href = p.address || "").replace(/^http:\/\/|\/$/g, "");
  if (p.url && !$("#qr").dataset.host) { $("#qr").innerHTML = p.qr; $("#join-url").textContent = $("#join-url").href = p.url; }
  const first = p.next.find(s => s.ready), line = first ? t("Next: {0}", entry(first)) : "";
  if (p.next.length > nextUp.length && !stage.hidden) wake();      // somebody picked a song: let it be seen
  nextUp = p.next; fetchAhead(); count();
  $("#then").textContent = line; $("#skip").title = line || t("Songbook");
  $("#queue").hidden = !p.next.length;
  $("#queue ol").replaceChildren(...p.next.map((s, i) => el("li", {}, el("div", {}, el("strong", { textContent: name(s) }),
    el("small", { textContent: [people(s.singers), s.votes ? "👍 " + s.votes : "", s.ready ? "" : t("still being prepared")].filter(Boolean).join(" · ") })),
    i ? iconButton("top", t("Move to the top"), () => api(`next/${s.id}/first`, "POST", {}).catch(sorry)) : el("span"),
    iconButton("remove", t("Remove"), () => api("next/" + s.id, "DELETE").catch(sorry)))));
  $("#start").hidden = !first;
  if (stage.hidden) book.show();
}
$("#start").onclick = () => { audio(); ctx.resume(); skip(); };
/* The host's phone. Its code is only shown on request, since it lets a phone pause, skip and remove. */
if (["localhost", "127.0.0.1", "[::1]"].includes(location.hostname)) $("#host-code").hidden = $("#network").hidden = false;
$("#network input").onchange = e => api("network", "PUT", { lan: e.target.checked }).then(guests, err => { e.target.checked = !e.target.checked; sorry(err); });
$("#host-code").onclick = async () => {
  const box = $("#qr"), on = !box.dataset.host;
  if (on) { const h = await api("host").catch(sorry); if (!h?.url) return; box.dataset.host = 1; box.innerHTML = h.qr; $("#join-url").textContent = t("Only for the host's phone"); $("#join-url").removeAttribute("href"); }
  else { delete box.dataset.host; guests(); }
  $("#host-code").textContent = on ? t("Show the guests' code again") : t("Remote control for me");
};
const slide = (id, v) => { const e = $("#" + id); e.value = clamp(v, 0, 1); e.oninput({ target: e }); share(); };
const COMMANDS = {
  toggle: () => !buffers || resting && nextUp.some(s => s.ready) ? skip() : toggle(), skip, again: () => $("#finale").hidden ? seek(0) : $("#again").onclick(),
  music: v => slide("music", v), voice: v => slide("voice", v), key: v => setKey(key + v), back: () => pressNext("#backs"), style: () => pressNext("#styles"),
};
const host = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);      // until something was played, commands go to the PC itself
const news = new EventSource("/api/events");
news.onmessage = e => {
  const d = JSON.parse(e.data);
  if (d.type === "react" && !stage.hidden) { party.emoji(d.emoji); cheers[d.emoji === "🍅" ? "bad" : "good"]++; if (resting) judge(); }
  if (d.type === "control" && (d.screen ? d.screen === screenId : host) && !taps.on) { COMMANDS[d.do]?.(d.value); wake(); }
  if (d.type === "show" && d.screen !== screenId) { if (d.playing) mine = false; elsewhere = d.id && d.playing ? performance.now() + 15000 : 0; }
  if (d.type === "next") guests();
  if (d.type === "songs" && stage.hidden) refresh();
};
news.onopen = guests;

/* ---------- controls ---------- */
let idle, dragging = false;
function wake() {
  stage.classList.remove("idle");
  clearTimeout(idle);
  if (playing && $("#panel").hidden && !use.learning) idle = setTimeout(() => stage.classList.add("idle"), 2600);
}
function choose(group, key, fallback) {
  const set = v => {
    if (key === "back") { insists = !!song?.video && filmed(v) && (insists || filmed(wished) && !filmed(stage.dataset.back)); wished = v; setStage(song ? now() : 0); }
    else stage.dataset[key] = v;
    save(key, v); words.refresh(); if (song) share();
    for (const b of document.querySelectorAll(group + " button")) b.setAttribute("aria-pressed", b.value === v);
  };
  $(group).onclick = e => e.target.value && set(e.target.value);
  set(load(key, fallback));
}
function setNudge(v) {
  nudge = Math.round(v * 10) / 10;
  $("#nudge output").textContent = `${nudge > 0 ? "+" : ""}${nudge.toLocaleString(lang, { minimumFractionDigits: 1 })} s`;
  if (song) { save("nudge." + song.id, nudge); share(); }
}
function setDelay(v) {
  v = clamp(Math.round(v * 100) / 100, -.3, 1);
  if (heard) heard.extra = v;
  $("#delay output").textContent = $("#synctest output").textContent = `${Math.round(v * 1000)} ms`;
  save("delay", v);
}
/* A ball that lands once a second, with a beep, to match picture and speakers by eye and ear. */
let testing;
function check(on) {
  $("#synctest").hidden = !on; stage.classList.toggle("over", on);
  cancelAnimationFrame(testing);
  if (!on) return;
  if (playing) pause();
  audio(); ctx.resume(); $("#panel").hidden = true; $("#look").setAttribute("aria-expanded", false); wake();
  let next = Math.ceil(ctx.currentTime + .2);
  const [dot] = $("#court").children;
  const run = () => {
    testing = requestAnimationFrame(run);
    heard.sample();
    for (; next < ctx.currentTime + .5; next++) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = 1200; o.connect(g).connect(ctx.destination);
      g.gain.setValueAtTime(.35, next); g.gain.exponentialRampToValueAtTime(.001, next + .06);
      o.start(next); o.stop(next + .07);
    }
    const u = ((heard.heard(performance.now() + 12) % 1) + 1) % 1;
    dot.style.transform = `translateY(${-3 * u * (1 - u) * $("#court").clientHeight}px)`;
    $("#court").classList.toggle("hit", u < .09);
  };
  run();
}
$("#check").onclick = () => check(true);
$("#checked").onclick = () => check(false);
$("#synctest").onclick = $("#delay").onclick = e => e.target.value && e.target.tagName === "BUTTON" && setDelay(+load("delay", 0) + +e.target.value);
for (const id of ["music", "voice", "drums", "guitar"]) $("#" + id).oninput = e => { save(memory(id), e.target.value); levels(); };
choose("#styles", "style", "fill");
choose("#backs", "back", "video");
choose("#crowds", "crowd", "on");
used();
$("#look").onclick = () => { const p = $("#panel"); p.hidden = !p.hidden; $("#look").setAttribute("aria-expanded", !p.hidden); wake(); };
$("#doing").onclick = () => { $("#look").click(); $("#panel").scrollTop = 0; };
const pressNext = (group, random) => {
  const all = [...document.querySelectorAll(group + " button")], i = all.findIndex(b => b.ariaPressed === "true");
  all[(i + (random ? 1 + Math.floor(Math.random() * (all.length - 1)) : 1)) % all.length].click();
};
const surprise = () => { pressNext("#backs", true); pressNext("#styles", true); if (crowd()) party.confetti(60); };
$("#surprise").onclick = surprise;
$("#nudge").onclick = e => e.target.value && e.target.tagName === "BUTTON" && setNudge(nudge + +e.target.value);
const toggle = () => playing ? pause() : play();
$("#play").onclick = $("#big-play").onclick = toggle;
$("#seek").oninput = e => { dragging = true; if (!playing) seek(+e.target.value); };
$("#seek").onchange = e => { dragging = false; seek(+e.target.value); };
$("#back").onclick = () => { location.hash = ""; };
/* Full screen. A phone held upright gets a landscape stage: by locking the orientation where the browser can (Android),
   otherwise by turning the stage itself (iPhone). CSS turns it only while the screen is upright. */
const upright = matchMedia("(orientation: portrait)"), touch = matchMedia("(pointer: coarse)");
function leaveFull() {
  stage.classList.remove("turned"); words.refresh();
  if (document.fullscreenElement) document.exitFullscreen();
}
async function full() {
  if (document.fullscreenElement || (stage.classList.contains("turned") && upright.matches)) return leaveFull();
  try { await stage.requestFullscreen({ navigationUI: "hide" }); } catch { /* iPhone: no full screen for pages */ }
  if (!touch.matches) return;
  try { await screen.orientation.lock("landscape"); } catch { stage.classList.add("turned"); words.refresh(); }
}
$("#full").onclick = full;
document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement) leaveFull(); });
const canFill = () => { $("#full").hidden = !stage.requestFullscreen && !(touch.matches && upright.matches); };
upright.onchange = canFill; canFill();

stage.onpointermove = e => e.pointerType === "mouse" && wake();
let wasIdle = false;
stage.addEventListener("pointerdown", () => { wasIdle = stage.classList.contains("idle"); wake(); }, true);
// A mouse click plays or pauses. A tap brings the controls up or away, as in every video app.
$("#lyrics").onclick = $("#scrim").onclick = scene.onclick = e => {
  if (!$("#panel").hidden) $("#look").click();
  else if (e.pointerType !== "touch") buffers && toggle();
  else if (!wasIdle && playing) { clearTimeout(idle); stage.classList.add("idle"); }
};
// Small screens keep the sliders in the Show panel, so the lyrics have room.
new ResizeObserver(() => {
  words.refresh();
  const small = stage.clientWidth < 900 || stage.clientHeight < 480;
  stage.classList.toggle("small", small);
  if (small && $("#mix").parentNode !== $("#panel")) $("#panel").append($("#mix"), $("#surprise"), $("#fix"));
  $("#doing").hidden = small;
  if (!small && $("#mix").parentNode === $("#panel")) { $("#time").after($("#mix")); $("#look").before($("#surprise")); $(".top").append($("#fix")); }
}).observe(stage);
new ResizeObserver(([e]) => stage.style.setProperty("--bar", e.target.offsetHeight + 8 + "px")).observe($(".bottom"));
document.fonts.ready.then(() => words.refresh());
addEventListener("keydown", e => {
  if (stage.hidden || $("#editor").open || !buffers || e.ctrlKey || e.metaKey || e.altKey) return;
  if (taps.on) return taps.key(e);
  const range = e.target.type === "range";
  if (e.key === " " && e.target.tagName !== "BUTTON") toggle();
  else if (e.key === "ArrowLeft" && !range) seek(now() - 5);
  else if (e.key === "ArrowRight" && !range) seek(now() + 5);
  else if (e.key === "f") full();
  else if (e.key === "+") setKey(key + 1);
  else if (e.key === "-") setKey(key - 1);
  else if (e.key === "Escape") location.hash = "";
  else if (use.learning) { if (e.key === "r") setLoop(); else if (e.key === ",") setSpeed(speed - 10); else if (e.key === ".") setSpeed(speed + 10); else return; }
  else if (e.key === "s") pressNext("#backs");
  else if (e.key === "l") pressNext("#styles");
  else if (e.key === "x") surprise();
  else if (e.key === "c") party.confetti();
  else if (e.key === "n") skip();
  else return;
  e.preventDefault(); wake();
});

/* ---------- tapping the timing ---------- */
const taps = new Taps($("#tapping"), {
  time: () => now() - nudge, start: at => { $("#panel").hidden = true; play(Math.max(0, at + nudge)); stage.classList.add("over"); },
  end: () => { stage.classList.remove("over"); if (playing) pause(); },
  save: async lines => { song.lyrics = await api(`songs/${song.id}/lyrics`, "PUT", { lines, tapped: true }); words.set(song.lyrics); },
});
const DOUBT = -5;      // lines whose letters were hardly heard where they were put
function tapFrom(i) { editor.close(); taps.begin(song.lyrics.lines, i); }
$("#tap-all").onclick = () => tapFrom(0);

/* ---------- lyrics editor ---------- */
const editor = $("#editor");
let picked = null;
async function search() {
  $("#found").replaceChildren(el("li", { textContent: t("Searching…") }));
  try {
    const list = await api(`songs/${song.id}/candidates?` + new URLSearchParams({ artist: $("#f-artist").value, track: $("#f-track").value }));
    $("#found").replaceChildren(...list.map(c => el("li", {}, el("button", {
      type: "button", onclick: () => { $("#text").value = c.text; picked = c; },
    }, el("span", { textContent: `${c.artist} – ${c.track}` }), el("em", { textContent: t("{0}% match", Math.round(c.similarity * 100)) })))));
    if (!list.length) $("#found").replaceChildren(el("li", { textContent: t("Nothing found. Try another spelling, or paste the lyrics below.") }));
  } catch (e) { $("#found").replaceChildren(el("li", { textContent: e.message })); }
}
$("#fix").onclick = () => {
  if (!buffers) return;
  if (playing) pause();
  const s = song.lyrics.source;
  $("#source").textContent = [{ lrclib: t("Current lyrics: {0} – {1}, from LRCLIB.", s.artist, s.track), transcribed: t("No published lyrics were found, so these were written down by ear and may contain mistakes."), user: t("These are the lyrics you chose."), none: t("No lyrics were found for this song. Search for them here or paste them below.") }[s.kind], s.mended && t("Where this recording differs from them, they were corrected by ear.")].filter(Boolean).join(" ");
  $("#f-artist").value = song.artist || ""; $("#f-track").value = song.track || "";
  $("#text").value = song.lyrics.lines.map(l => l.text).join("\n");
  $("#edit-error").textContent = ""; picked = null;
  const doubts = song.lyrics.lines.map((l, i) => [l, i]).filter(([l]) => l.score < DOUBT && !l.by_hand);
  $("#doubts").hidden = !doubts.length; $("#tap-all").hidden = !song.lyrics.lines.length;
  $("#doubts ul").replaceChildren(...doubts.map(([l, i]) => el("li", {}, el("button", { type: "button", onclick: () => tapFrom(i) }, el("time", { textContent: clock(l.start) }), el("span", { textContent: l.text })))));
  $("#found").replaceChildren(); editor.showModal(); if ($("#online input").checked) search();
};
$("#find").onsubmit = e => { e.preventDefault(); search(); };
$("#cancel").onclick = () => editor.close();
$("#save").onclick = async () => {
  const b = $("#save"), text = $("#text").value;
  b.disabled = true; b.textContent = t("Timing the words…"); $("#edit-error").textContent = "";
  try {
    // An untouched search result keeps its line times, which help the aligner.
    song.lyrics = await api(`songs/${song.id}/lyrics`, "PUT", picked && picked.text === text ? { lines: picked.lines } : { text });
    words.set(song.lyrics); editor.close();
  } catch (e) { $("#edit-error").textContent = e.message; }
  b.disabled = false; b.textContent = t("Save and re-time");
};

addEventListener("hashchange", route);
route();
