import { Ears, Party, SCENES } from "./show.js";
import { Picture, SoundClock } from "./sync.js";
import { uploads } from "./upload.js";
import { lang, message, t, translatePage } from "./i18n.js";

translatePage();

const $ = s => document.querySelector(s);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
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
// Share of the total time and typical seconds per minute of music, used to estimate progress.
const STAGES = {
  queued: ["Waiting for its turn", 0, 0, 1], read: ["Reading the file", 0, .04, 1],
  separate: ["Taking the voice out", .04, .7, 14], listen: ["Listening to the singing", .7, .88, 6],
  align: ["Timing every word", .88, .96, 2], finish: ["Finishing up", .96, 1, 2],
};
let wanted = null, timer;

async function refresh() {
  clearTimeout(timer);
  let d;
  try { d = await api("songs"); } catch (e) { $("#add-error").textContent = e.message; timer = setTimeout(refresh, 4000); return; }
  $("#jobs").replaceChildren(...d.jobs.map(j => {
    if (j.stage === "failed") {
      const li = el("li", { className: "failed" }, el("b", { textContent: j.title }));
      li.append(el("button", { textContent: t("Dismiss"), onclick: async () => { await api("songs/" + j.id, "DELETE"); refresh(); } }), el("span", { textContent: message(j.error) }));
      return li;
    }
    const [text, a, b, rate] = STAGES[j.stage] || STAGES.queued;
    const part = 1 - Math.exp(-1.6 * j.elapsed / (rate * (j.duration || 240) / 60 + 3));
    return el("li", {}, el("b", { textContent: j.title }), el("span", { textContent: t(text) }), el("progress", { max: 1, value: a + (b - a) * part }));
  }));
  $("#book").hidden = !d.songs.length;
  $("#songs").replaceChildren(...d.songs.map(s => el("li", {},
    el("a", { href: "#" + s.id }, s.cover ? el("img", { src: `/media/${s.id}/cover.jpg`, alt: "", loading: "lazy" }) : el("i", { className: "nocover", textContent: "♪" }),
      el("strong", { textContent: s.track || s.title }), el("small", { textContent: s.artist || "" }), el("time", { textContent: clock(s.duration) })),
    el("button", { textContent: t("Remove"), onclick: async () => { if (confirm(t("Remove “{0}” from your songbook?", s.track || s.title))) { await api("songs/" + s.id, "DELETE"); refresh(); } } }))));
  if (wanted && d.songs.some(s => s.id === wanted)) { const id = wanted; wanted = null; if (!location.hash) location.hash = id; }
  if (d.jobs.some(j => j.stage !== "failed")) timer = setTimeout(refresh, 1000);
}

uploads($("#add"), (text, calm) => { $("#add-error").textContent = text; $("#add-error").className = calm ? "calm" : ""; }, d => {
  if (d.ready && stage.hidden) location.hash = d.id; else { wanted = d.id; refresh(); }
});
// Looking up lyrics is this PC's choice, so guests don't see the switch.
api("settings").then(s => {
  $("#online input").checked = s.online;
  $("#online").hidden = !["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
}, () => { });
$("#online input").onchange = e => api("settings", "PUT", { online: e.target.checked }).catch(err => { e.target.checked = !e.target.checked; $("#add-error").textContent = err.message; });

/* ---------- player ---------- */
const stage = $("#stage"), video = $("#video"), linesBox = $("#lines"), ball = $("#ball");
const save = (k, v) => localStorage.setItem("karaoke." + k, v);
const load = (k, d) => localStorage.getItem("karaoke." + k) ?? d;
let ctx, gains, song = null, buffers = null, sources = [], playing = false, startedAt = 0, position = 0, nudge = 0, view = null, frame, ears, heard, turn = 0;
const party = new Party($("#party")), scene = $("#scene"), pen2d = scene.getContext("2d");
const usesVideo = () => song?.video && ["video", "dim"].includes(stage.dataset.back);

function audio() {
  if (ctx) return;
  if (navigator.audioSession) navigator.audioSession.type = "playback";     // iPhone: play even when set to silent
  ctx = new AudioContext({ latencyHint: "playback" });
  heard = new SoundClock(ctx);
  setDelay(+load("delay", 0));
  gains = { instrumental: ctx.createGain(), vocals: ctx.createGain() };
  ears = new Ears(ctx);
  for (const g of Object.values(gains)) g.connect(ctx.destination);
  levels();
}
const levels = () => { if (gains) { gains.instrumental.gain.value = +$("#music").value; gains.vocals.gain.value = +$("#voice").value; } };
// What the audience hears at a moment, including the delay of the speakers. While a start is being prepared, time stands still.
const now = (ms) => playing && startedAt !== null ? clamp(heard.heard(ms) - startedAt, position, song.duration) : position;
const picture = new Picture(video, ms => playing && startedAt !== null ? heard.heard(ms) - startedAt : position);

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
  position = from; startedAt = null; playing = true;
  $("#big-play").hidden = $("#finale").hidden = true; stage.classList.remove("over");
  icon(); wake();
  await Promise.all([ctx.resume(), usesVideo() && picture.cue(from)]);
  if (me !== turn || !buffers) return;
  heard.reset();
  const at = ctx.currentTime + .08;
  startedAt = at - from;
  sources = Object.keys(gains).map(k => {
    const s = ctx.createBufferSource();
    s.buffer = buffers[k]; s.connect(gains[k]); s.connect(k === "vocals" ? ears.voice : ears.music); s.start(at, from);
    return s;
  });
  sources[0].onended = finish;
  // Let the picture roll when the first sound leaves the speakers, not when it is sent there.
  if (usesVideo()) setTimeout(() => me === turn && picture.roll(), Math.max(0, (at - heard.heard()) * 1000 - 30));
}
function pause() {
  position = now(); playing = false; turn++;
  halt(); video.pause(); icon(); wake();
}
function seek(t) {
  t = clamp(t, 0, song.duration);
  if (playing) play(t); else { position = t; if (song.video) video.currentTime = Math.max(0, t - picture.late); }
}
const icon = () => { $("#play").innerHTML = `<svg viewBox="0 0 24 24"><path d="${playing ? "M6 4h4v16H6zM14 4h4v16h-4z" : "M7 4v16l13-8z"}"/></svg>`; };

let openId = 0;
async function open(id) {
  const me = ++openId;
  close();
  clearTimeout(timer);
  $("#home").hidden = true; stage.hidden = false;
  $("#loading").hidden = false; $("#loading span").textContent = t("Loading the song…");
  $("#big-play").hidden = true;
  try {
    const s = await api("songs/" + id);
    if (me !== openId) return;
    song = s; position = 0; picture.late = s.late || 0;
    document.title = $("#now").textContent = [s.artist, s.track].filter(Boolean).join(" – ");
    $("#seek").max = s.duration;
    setNudge(+load("nudge." + id, 0));
    if (s.video) video.src = `/media/${id}/${s.video}`; else video.removeAttribute("src");
    audio();
    const [i, v] = await Promise.all(["instrumental", "vocals"].map(async n => {
      const r = await fetch(`/media/${id}/${n}.flac`);
      if (!r.ok) throw new Error(t("The audio of this song is missing. Remove it and add it again."));
      return ctx.decodeAudioData(await r.arrayBuffer());
    }));
    if (me !== openId) return;
    buffers = { instrumental: i, vocals: v };
    prepare();
    $("#loading").hidden = true;
    $("#big-play").hidden = false;
    icon(); wake(); tick();
    if (!s.lyrics.lines.length) $("#fix").click();
    else if (navigator.userActivation?.isActive) play(0);
  } catch (e) { if (me === openId) $("#loading span").textContent = e.message; }
}
function close() {
  cancelAnimationFrame(frame);
  if (playing) pause();
  if (!$("#synctest").hidden) check(false);
  halt(); playing = false; turn++; song = buffers = view = null;
  video.removeAttribute("src"); video.load();
  stage.classList.remove("over"); $("#finale").hidden = true; $("#panel").hidden = true; $("#look").setAttribute("aria-expanded", false);
  linesBox.replaceChildren(); ball.className = ""; $("#count").className = "";
}
function route() {
  const id = location.hash.slice(1);
  if (/^[\w-]{11}$/.test(id)) open(id);
  else { openId++; close(); stage.hidden = true; $("#home").hidden = false; document.title = "Karaoke Anything"; leaveFull(); refresh(); }
}

/* ---------- lyrics ---------- */
const LEAD = 4, HOLD = .6, BREAK = 6;
function prepare() {
  const ls = song.lyrics.lines;
  // A line stays up until the next one is about to be sung; in long breaks the screen is cleared.
  song.show = ls.map((l, i) => {
    const prev = ls[i - 1], next = ls[i + 1];
    const gap = prev ? l.start - prev.end : l.start;
    const from = gap > BREAK ? l.start - LEAD : prev ? Math.max(prev.end, Math.min(prev.end + HOLD, l.start - .25)) : 0;
    return { from, count: gap > BREAK, until: next && next.start - l.end <= BREAK ? Infinity : l.end + 1.5 };
  });
  view = null;
}
const PARTS = new Intl.Segmenter();
function lineNode(l) {
  const d = el("div", { className: "lyric", lang: song.lyrics.language });
  l.words.forEach((w, i) => { const s = el("span", { className: "w", textContent: w.t }); s.dataset.t = w.t;
    s.style.setProperty("--h", (i * 67 + l.n * 40) % 360); s.style.setProperty("--r", `${(i * 37 + l.n * 11) % 9 - 4}deg`);
    if (stage.dataset.style === "hop") s.replaceChildren(...[...PARTS.segment(w.t)].map(c => {
      const q = el("span", { className: "ch", textContent: c.segment }); q.at = w.c[c.index] ?? w.s;
      q.style.setProperty("--h", (i * 67 + c.index * 24) % 360); q.style.setProperty("--r", c.index % 2 ? "9deg" : "-9deg"); return q;
    }));
    d.append(i ? " " : "", s); });
  return d;
}
function show(i) {
  const ls = song.lyrics.lines;
  linesBox.replaceChildren();
  view = { i };
  if (i < 0) return;
  linesBox.append(lineNode(ls[i]));
  if (ls[i + 1] && song.show[i].until === Infinity) linesBox.append(lineNode(ls[i + 1]));
  const pen = document.createElement("canvas").getContext("2d");
  pen.font = `800 100px Bricolage, system-ui, sans-serif`;
  view.words = [...linesBox.firstChild.querySelectorAll(".w")].map((node, k) => {
    const w = ls[i].words[k], full = pen.measureText(w.t).width || 1;
    const stops = [...w.c.map((t, n) => [t, pen.measureText(w.t.slice(0, n)).width / full]), [w.e, 1]];
    return { ...w, node, stops, x: node.offsetLeft + node.offsetWidth / 2, y: node.offsetTop + node.offsetHeight * .16 };
  });
}
function progress(w, t) {
  if (t <= w.s) return 0;
  if (t >= w.e) return 1;
  for (let k = 1; k < w.stops.length; k++) {
    const [t1, p1] = w.stops[k], [t0, p0] = w.stops[k - 1];
    if (t < t1) return p0 + (p1 - p0) * (t - t0) / (t1 - t0);
  }
  return 1;
}
function draw(t) {
  const ls = song.lyrics.lines, sh = song.show;
  let i = -1;
  while (i + 1 < ls.length && sh[i + 1].from <= t) i++;
  if (i >= 0 && t > sh[i].until) i = -1;
  if (!view || view.i !== i) show(i);
  const left = i >= 0 && sh[i].count ? ls[i].start - t : 0;
  $("#count").className = left > 0 ? "show" : "";
  [...$("#count").children].forEach((d, k) => d.className = left < 3 - k ? "off" : "");
  if (i < 0) { ball.className = ""; return; }
  const mode = stage.dataset.style, ws = view.words;
  for (const w of ws) {
    const p = mode === "fill" ? progress(w, t) : +(t >= w.s);
    w.node.style.setProperty("--p", (p * 100).toFixed(1) + "%");
    w.node.classList.toggle("done", p >= 1);
    w.node.classList.toggle("on", t >= w.s && t < w.e);
    if (mode === "hop") for (const q of w.node.children) q.classList.toggle("hit", t >= q.at);
  }
  if (mode === "ball") bounce(ws, t);
}
function bounce(ws, t) {
  const size = parseFloat(getComputedStyle($("#lyrics")).fontSize);
  let k = -1;
  while (k + 1 < ws.length && ws[k + 1].s <= t) k++;
  const to = ws[k + 1], from = ws[k];
  let x, y;
  if (!to) { x = from.x; y = from.y; }
  else {
    const start = from ? from.s : to.s - .6, jump = Math.min(to.s - start, .7), t0 = to.s - jump;
    const u = clamp((t - t0) / jump, 0, 1), a = from || { x: to.x - size * 1.2, y: to.y };
    x = a.x + (to.x - a.x) * u;
    y = a.y + (to.y - a.y) * u - 4 * u * (1 - u) * size * clamp(jump * 1.4, .25, .7);
  }
  ball.className = "show";
  const land = from ? Math.max(0, 1 - (t - from.s) / .13) : 0;      // squash on landing
  ball.style.transform = `translate(${x}px,${y}px) scale(${1 + .35 * land},${1 - .35 * land})`;
}
function tick() {
  if (!song || !buffers) return;
  frame = requestAnimationFrame(tick);
  if (playing) heard.sample();
  const t = now(performance.now() + 12);       // this drawing reaches the screen about one frame from now
  draw(t - nudge);
  perform(t);
  if (document.activeElement !== $("#seek") || !dragging) $("#seek").value = t;
  $("#time").textContent = `${clock(t)} / ${clock(song.duration)}`;
  if (!usesVideo()) { if (!video.paused) video.pause(); }
  else if (playing && startedAt !== null && t > position + .5 && t < video.duration - .5) video.paused ? picture.join() : picture.tick();
}

/* ---------- show ---------- */
let lastFrame = 0, cheered = -1;
function perform(t) {
  const at = performance.now() / 1000, dt = Math.min(.1, at - lastFrame);
  lastFrame = at;
  const k = Math.min(1, 1600 / stage.clientWidth), W = Math.round(stage.clientWidth * k), H = Math.round(stage.clientHeight * k);
  for (const c of [scene, party.canvas]) if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  const m = ears.listen(t, dt), i = view?.i ?? -1;
  if (i >= 0) m.line = i;
  if (playing && i > 0 && song.show[i].count && t - nudge > song.lyrics.lines[i].start && cheered !== i) { cheered = i; if (crowd()) party.confetti(90); }
  SCENES[stage.dataset.back]?.(pen2d, W, H, at, dt, m);
  party.frame(at, dt, m, crowd());
}
const crowd = () => stage.dataset.crowd === "on";
const VERDICTS = ["The neighbours have noticed.", "Somewhere, a dog is howling along.", "The shower wants its star back.", "Glass count: three broken. Respect.",
  "Your agent called. Then hung up. Then called again.", "The cats give you five out of five fish.", "That high note is now a protected landmark.", "Technically, that was singing.",
  "The microphone has asked for a day off.", "Louder than the original. That counts."];
async function finish() {
  pause(); position = 0;
  $("#finale h2").textContent = t("What a performance!");
  $("#finale p").textContent = t(VERDICTS[Math.floor(Math.random() * VERDICTS.length)]);
  $("#finale").hidden = false; $("#panel").hidden = true; $("#look").setAttribute("aria-expanded", false);
  stage.classList.add("over");
  for (let i = 0; i < 3; i++) setTimeout(() => party.confetti(200), i * 500);
  "👏🎉🎤❤️🔥👏🎉".match(/\p{Extended_Pictographic}\uFE0F?/gu).forEach((e, i) => setTimeout(() => party.emoji(e), i * 180));
  const { next } = await api("party").catch(() => ({ next: [] }));
  $("#next").textContent = next.length ? t("Next: {0}", next[0].track || next[0].title) : t("Songbook");
}
$("#again").onclick = () => play(0);
$("#next").onclick = async () => {
  const { id } = await api("next/take", "POST", {}).catch(() => ({}));
  if (id === location.hash.slice(1)) play(0); else location.hash = id || "";
};
async function guests() {
  const p = await api("party").catch(() => null);
  if (!p) return;
  $("#join").hidden = !p.url;
  if (p.url) { $("#qr").innerHTML = p.qr; $("#join-url").textContent = $("#join-url").href = p.url; }
  $("#queue").hidden = !p.next.length;
  $("#queue ol").replaceChildren(...p.next.map(s => el("li", {}, `${s.track || s.title} `, el("button", { textContent: t("Skip"), onclick: () => api("next/" + s.id, "DELETE") }))));
}
const news = new EventSource("/api/events");
news.onmessage = e => {
  const d = JSON.parse(e.data);
  if (d.type === "react" && !stage.hidden) party.emoji(d.emoji);
  if (d.type === "next") guests();
  if (d.type === "songs" && stage.hidden) refresh();
};
news.onopen = guests;

/* ---------- controls ---------- */
let idle, dragging = false;
function wake() {
  stage.classList.remove("idle");
  clearTimeout(idle);
  if (playing && $("#panel").hidden) idle = setTimeout(() => stage.classList.add("idle"), 2600);
}
function choose(group, key, fallback) {
  const set = v => {
    stage.dataset[key] = v; save(key, v); view = null;
    for (const b of document.querySelectorAll(group + " button")) b.setAttribute("aria-pressed", b.value === v);
  };
  $(group).onclick = e => e.target.value && set(e.target.value);
  set(load(key, fallback));
}
function setNudge(v) {
  nudge = Math.round(v * 10) / 10;
  $("#nudge output").textContent = `${nudge > 0 ? "+" : ""}${nudge.toLocaleString(lang, { minimumFractionDigits: 1 })} s`;
  if (song) save("nudge." + song.id, nudge);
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
    dot.style.transform = `translateY(${-4 * u * (1 - u) * 75}cqh)`;
    $("#court").classList.toggle("hit", u < .09);
  };
  run();
}
$("#check").onclick = () => check(true);
$("#checked").onclick = () => check(false);
$("#synctest").onclick = $("#delay").onclick = e => e.target.value && e.target.tagName === "BUTTON" && setDelay(+load("delay", 0) + +e.target.value);
for (const [id, d] of [["music", 1], ["voice", 0]]) {
  $("#" + id).value = load(id, d);
  $("#" + id).oninput = e => { save(id, e.target.value); levels(); };
}
choose("#styles", "style", "fill");
choose("#backs", "back", "video");
choose("#crowds", "crowd", "on");
$("#look").onclick = () => { const p = $("#panel"); p.hidden = !p.hidden; $("#look").setAttribute("aria-expanded", !p.hidden); wake(); };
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
  stage.classList.remove("turned"); view = null;
  if (document.fullscreenElement) document.exitFullscreen();
}
async function full() {
  if (document.fullscreenElement || (stage.classList.contains("turned") && upright.matches)) return leaveFull();
  try { await stage.requestFullscreen({ navigationUI: "hide" }); } catch { /* iPhone: no full screen for pages */ }
  if (!touch.matches) return;
  try { await screen.orientation.lock("landscape"); } catch { stage.classList.add("turned"); view = null; }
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
  view = null;
  const small = stage.clientWidth < 760 || stage.clientHeight < 480;
  stage.classList.toggle("small", small);
  if (small && $("#mix").parentNode !== $("#panel")) $("#panel").append($("#mix"), $("#surprise"));
  if (!small && $("#mix").parentNode === $("#panel")) { $("#time").after($("#mix")); $("#look").before($("#surprise")); }
}).observe(stage);
new ResizeObserver(([e]) => stage.style.setProperty("--bar", e.target.offsetHeight + 8 + "px")).observe($(".bottom"));
document.fonts.ready.then(() => view = null);
addEventListener("keydown", e => {
  if (stage.hidden || $("#editor").open || !buffers || e.ctrlKey || e.metaKey || e.altKey) return;
  const range = e.target.type === "range";
  if (e.key === " " && e.target.tagName !== "BUTTON") toggle();
  else if (e.key === "ArrowLeft" && !range) seek(now() - 5);
  else if (e.key === "ArrowRight" && !range) seek(now() + 5);
  else if (e.key === "f") full();
  else if (e.key === "s") pressNext("#backs");
  else if (e.key === "l") pressNext("#styles");
  else if (e.key === "x") surprise();
  else if (e.key === "c") party.confetti();
  else if (e.key === "Escape") location.hash = "";
  else return;
  e.preventDefault(); wake();
});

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
  $("#source").textContent = { lrclib: t("Current lyrics: {0} – {1}, from LRCLIB.", s.artist, s.track), transcribed: t("No published lyrics were found, so these were written down by ear and may contain mistakes."), user: t("These are the lyrics you chose."), none: t("No lyrics were found for this song. Search for them here or paste them below.") }[s.kind];
  $("#f-artist").value = song.artist || ""; $("#f-track").value = song.track || "";
  $("#text").value = song.lyrics.lines.map(l => l.text).join("\n");
  $("#edit-error").textContent = ""; picked = null;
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
    prepare(); editor.close();
  } catch (e) { $("#edit-error").textContent = e.message; }
  b.disabled = false; b.textContent = t("Save and re-time");
};

addEventListener("hashchange", route);
route();
