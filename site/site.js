import { Ears, Party, SCENES } from "./show.js";
import { SoundClock } from "./sync.js";
import { Words } from "./words.js";
import { Notes } from "./notes.js";
import { t, translatePage } from "./i18n.js";

const headlines = [...document.querySelectorAll("#title .lyric")].map(line => line.textContent);      // before their words are translated one by one
translatePage();
document.documentElement.classList.add("js");
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const stage = $("#stage"), scene = $("#scene"), pen = scene.getContext("2d"), party = new Party($("#party"));

/* The headline is the first line of lyrics. */
$("#title").replaceChildren(...headlines.flatMap(line => {
  const d = Object.assign(document.createElement("span"), { className: "lyric" });
  for (const word of t(line).split(" ")) { const w = Object.assign(document.createElement("span"), { className: "w", textContent: word }); w.dataset.t = word; d.append(d.childNodes.length ? " " : "", w); }
  return [d, " "];
}));
const title = $$("#title .w"), first = $$("#title .lyric:first-child .w").length;
const sung = title.map((w, i) => [.7 + i * .42 + (i >= first ? .5 : 0), .36]);
for (const i of $$("img[alt]")) i.alt = i.alt && t(i.alt);
function headline(at) {
  title.forEach((w, i) => { const p = calm.matches ? 1 : Math.min(1, Math.max(0, (at - sung[i][0]) / sung[i][1])); w.style.setProperty("--p", p * 100 + "%"); w.classList.toggle("done", p === 1); });
}

/* ---------- the demo song, loaded when someone presses play ---------- */
const words = new Words({ root: $("#lyrics"), box: $("#lines"), ball: $("#ball"), count: $("#count") });
const quiet = { bass: 0, mid: 0, high: 0, voice: 0, pulse: 0, beats: 0, line: 0 };
let ctx, ears, heard, gain, buffers, song, sources = [], playing = false, startedAt = 0, position = 0;

const songData = fetch("lyrics.json").then(r => r.json());
async function load() {
  ctx = new AudioContext({ latencyHint: "playback" });
  if (navigator.audioSession) navigator.audioSession.type = "playback";
  ears = new Ears(ctx); heard = new SoundClock(ctx);
  gain = ctx.createGain(); gain.connect(ctx.destination); level();
  const sound = async n => { const r = await fetch(n + ".flac"); if (!r.ok) throw new Error(n); return ctx.decodeAudioData(await r.arrayBuffer()); };
  [song, ...buffers] = await Promise.all([songData, sound("vocals"), sound("instrumental")]);
  words.set(song); ears.times = song.beats;
}
const level = () => { if (gain) gain.gain.value = +$("#singer").value; };
function halt() { for (const s of sources) { s.onended = null; s.stop(); } sources = []; }
let turn = 0;
async function play() {
  const me = ++turn, note = $("#note");
  $("#go").disabled = true;
  try { if (!buffers) { note.textContent = t("Tuning the cats…"); await load(); } await ctx.resume(); }
  catch { note.textContent = t("The demo couldn't be loaded. Reload the page to try again."); buffers = null; return; }
  finally { $("#go").disabled = false; }
  if (me !== turn) return;
  note.textContent = t("Turn the singer down and take over.");
  heard.reset();
  const at = ctx.currentTime + .08;
  startedAt = at - position;
  sources = buffers.map((b, i) => {
    const s = ctx.createBufferSource(); s.buffer = b;
    s.connect(i ? ears.music : ears.voice); s.connect(i ? ctx.destination : gain); s.start(at, position); return s;
  });
  sources[1].onended = () => { stop(); position = 0; note.textContent = t(VERDICTS[Math.floor(Math.random() * VERDICTS.length)]); $("#title").hidden = false; words.clear(); words.set(song); party.confetti(260); born = performance.now() / 1000; wake(); };
  playing = true; $("#title").hidden = true; words.refresh(); button(); wake();
}
function stop() { position = now(); playing = false; turn++; halt(); button(); }
const now = () => playing ? Math.max(position, heard.heard() - startedAt) : position;
const button = () => { $("#go path").setAttribute("d", playing ? "M6 4h4v16H6zM14 4h4v16h-4z" : "M7 4v16l13-8z"); $("#go span").textContent = playing ? t("Pause") : t("Play the demo"); };
const VERDICTS = ["The shower wants its star back.", "The cats give you five out of five fish.", "Glass count: three broken. Respect.", "Louder than the original. That counts."];
$("#go").onclick = scene.onclick = () => playing ? stop() : play();
$("#singer").oninput = level;

/* ---------- drawing, only while someone can see it ---------- */
let last = 0, born = performance.now() / 1000, frame = 0, seen = true;
function draw() {
  frame = 0;
  const at = performance.now() / 1000, dt = Math.min(.1, at - last); last = at;
  const k = Math.min(1, 1600 / stage.clientWidth) * Math.min(1.5, devicePixelRatio), W = Math.round(stage.clientWidth * k), H = Math.round(stage.clientHeight * k);
  for (const c of [scene, party.canvas]) if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  if (playing) heard.sample();
  const time = now(), m = playing ? ears.listen(time, dt) : quiet;
  if (!playing) quiet.voice = calm.matches ? .7 : title.some((w, i) => at - born > sung[i][0] && at - born < sung[i][0] + sung[i][1]) ? .75 : 0;      // the cats sing the headline
  if ($("#title").hidden) words.draw(time, stage.dataset.style); else headline(at - born);
  m.line = Math.max(0, words.line);
  SCENES[stage.dataset.back](pen, W, H, calm.matches && !playing ? 1 : at, dt, m);
  party.frame(calm.matches && !playing ? 1 : at, dt, m, true);
  if (seen && !document.hidden && (playing || party.bits.length || !calm.matches)) wake();
}
const wake = () => { frame ||= requestAnimationFrame(draw); };
new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }).observe(stage);
document.addEventListener("visibilitychange", wake);
new ResizeObserver(() => { words.refresh(); wake(); }).observe(stage);
document.fonts.ready.then(() => { words.refresh(); wake(); });

function choose(group, key) {
  const set = v => { stage.dataset[key] = v; if (key === "back") scene.setAttribute("aria-label", $(`[data-stage=${v}] img`).alt); for (const b of $$(group + " button")) b.setAttribute("aria-pressed", b.value === v); words.refresh(); wake(); };
  $(group).onclick = e => { if (!e.target.value) return; set(e.target.value); if (key === "style" && !playing) play(); };
  return set;
}
const setStage = choose("#backs", "back"), setLook = choose("#styles", "style");
setStage("cats");
for (const b of $$(".wall button")) b.onclick = () => {
  setStage(b.dataset.stage); setLook(b.dataset.look);
  scrollTo({ top: 0, behavior: calm.matches ? "auto" : "smooth" }); $("#go").focus({ preventScroll: true });
  if (!playing) play();
};

/* ---------- the song taken apart ---------- */
songData.then(({ peaks, from, to, lines }) => {
  const bars = (svg, list) => {
    const w = 960 / list.length;
    svg.innerHTML = `<path d="${list.map((p, i) => { const h = Math.max(2, p * 116); return `M${(i * w).toFixed(1)} ${(60 - h / 2).toFixed(1)}h${(w * .62).toFixed(1)}v${h.toFixed(1)}h-${(w * .62).toFixed(1)}z`; }).join("")}"/>`;
  };
  bars($(".voice svg"), peaks.vocals); bars($(".band svg"), peaks.instrumental);
  const track = $("#timed");
  for (const w of lines.flatMap(l => l.words)) if (w.s >= from - .1 && w.e <= to + .1) {
    const s = document.createElement("span"); s.textContent = w.t.replace(/[,.!]$/, "");
    s.style.left = (w.s - from) / (to - from) * 100 + "%"; s.style.width = (w.e - w.s) / (to - from) * 100 - .5 + "%"; track.append(s);
  }
}).catch(() => { });
new IntersectionObserver(([e], me) => { if (e.isIntersecting) { e.target.classList.add("apart"); me.disconnect(); } }, { threshold: .45 }).observe($("#lanes"));

/* ---------- notes to learn, drawn by the app's own code: the same four bars again and again ---------- */
const score = new Notes($("#score")), BARS = 8;
const again = list => [-1, 0, 1, 2].flatMap(n => list.map(([a, ...rest]) => [a + n * BARS, ...rest])).sort((a, b) => a[0] - b[0]);
const spans = list => [-1, 0, 1, 2].flatMap(n => list.map(([a, b, what]) => [a + n * BARS, b + n * BARS, what]));
score.set({
  drums: {
    cymbals: again(Array.from({ length: 32 }, (_, i) => [i / 4, i % 2 ? .5 : .8])), toms: again([[7, 1], [7.25, .8], [7.5, 1]]),
    snare: again([.5, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.75].map(a => [a, 1])), kick: again([0, 1, 1.25, 2, 3, 3.25, 4, 5, 5.25, 6].map(a => [a, 1])),
  },
  chords: spans([[0, 2, "C"], [2, 3, "F"], [3, 4, "C"], [4, 5, "F"], [5, 6, "C"], [6, 7, "G"], [7, 8, "C"]]),
  voice: spans([60, 60, 67, 67, 69, 69, 67, 0, 65, 65, 64, 64, 62, 62, 60, 0].map((n, i) => [i / 2, i / 2 + (i % 8 === 6 ? .95 : .42), n]).filter(n => n[2])),
});
let lesson = "drums", scoring = 0, shown = false;
function practise() {
  scoring = 0;
  score.draw(calm.matches ? 2.1 : performance.now() / 1000 % BARS, lesson, 0, null);
  if (shown && !document.hidden && !calm.matches) scoring = requestAnimationFrame(practise);
}
const practice = () => { scoring ||= requestAnimationFrame(practise); };
$("#parts").onclick = e => { if (!e.target.value) return; lesson = e.target.value; for (const b of $$("#parts button")) b.setAttribute("aria-pressed", b.value === lesson); practice(); };
new IntersectionObserver(([e]) => { shown = e.isIntersecting; practice(); }).observe($("#score"));
new ResizeObserver(practice).observe($("#score"));
document.addEventListener("visibilitychange", practice);

/* ---------- emojis from the phone ---------- */
const rain = new Party($("#rain")), section = $(".party");
let raining = 0, before = 0;
function pour() {
  raining = 0;
  const at = performance.now() / 1000, dt = Math.min(.1, at - before), c = rain.canvas; before = at;
  if (c.width !== section.clientWidth || c.height !== section.clientHeight) { c.width = section.clientWidth; c.height = section.clientHeight; }
  crowdAndRain(at, dt);
  if (rain.emojis.length || rain.bits.length) raining = requestAnimationFrame(pour);
}
function crowdAndRain(at, dt) {
  const { g, canvas: { width: W, height: H } } = rain;
  rain.frame(at, dt, quiet, false);
  g.save(); const h = Math.min(H, W * .42, 420); g.translate(0, H - h); rain.crowd(g, W, h, calm.matches ? 1 : at, { ...quiet, pulse: Math.min(1, rain.emojis.length / 6) * Math.abs(Math.sin(at * 6)) }); g.restore();
}
$("#cheer").onclick = e => {
  const b = e.target.closest("button"); if (!b) return;
  for (let i = 0; i < 3; i++) rain.emoji(b.textContent);
  if (b.textContent === "🎉") rain.confetti(160);
  raining ||= requestAnimationFrame(pour);
};
new ResizeObserver(() => { raining ||= requestAnimationFrame(pour); }).observe(section);
