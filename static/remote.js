import { chooseLanguage, message, t, translatePage } from "./i18n.js";
import { remaining, showJobs } from "./jobs.js";
import { Songbook, card, clock, el, name, people, singer } from "./songbook.js";
import { uploads } from "./upload.js";
import { Watch } from "./watch.js";
translatePage();
chooseLanguage(document.querySelector("#speak select"));
const $ = s => document.querySelector(s);
// The host's phone opens the page once with a key behind the #, and keeps it.
if (location.hash.startsWith("#host=")) { localStorage.setItem("karaoke.host", location.hash.slice(6)); history.replaceState(null, "", location.pathname); }
const hostKey = localStorage.getItem("karaoke.host");
async function api(path, body, method = body ? "POST" : "GET") {
  const headers = { ...body && { "Content-Type": "application/json" }, ...hostKey && { "X-Host": hostKey } };
  const r = await fetch("/api/" + path, { method, headers, body: body && JSON.stringify(body) }).catch(() => { throw new Error(t("The karaoke PC can't be reached.")); });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(typeof d.detail === "string" ? message(d.detail) : t("Something went wrong."));
  return d;
}
const say = (text, calm) => { $("#add-error").textContent = text; $("#add-error").className = calm ? "calm" : ""; };
const me = singer($("#singer"));
const signed = n => (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n);

/* ---------- songbook and queue ---------- */
let timer, drawn = "", queued = "", next = [], first = null;
const change = (...call) => api(...call).then(refresh, e => say(e.message));
const pick = id => { say(""); return change("next", { id, singer: me() }); };
const book = new Songbook($("#tools"), songs => {
  const now = JSON.stringify([songs, next.map(s => [s.id, s.mine, s.singers])]);
  if (now === drawn) return;
  drawn = now;
  $("#songs").replaceChildren(...songs.map(s => {
    const at = next.findIndex(n => n.id === s.id), joins = at >= 0 && me() && !next[at].singers.includes(me());
    return card(s, "", clock(s.duration), book.star(s),
      el("button", { className: "pick", textContent: at < 0 ? t("Sing") : joins ? t("Join in") : t("No. {0}", at + 1), disabled: at >= 0 && !joins, onclick: e => { e.target.disabled = true; pick(s.id).then(() => { drawn = ""; book.show(); }); } }));
  }));
  $("#none").hidden = !!songs.length;
  $("#none").textContent = book.songs.length ? t("No song in the songbook matches.") : t("No songs yet. Add the first one above.");
});
$("#singer").addEventListener("change", () => book.show());
async function refresh() {
  clearTimeout(timer);
  try {
    const [d, party] = await Promise.all([api("songs"), api("party")]);
    next = party.next;
    showJobs($("#jobs"), d.jobs);
    lineUp(d.jobs);
    book.set(d.songs);
    if (d.jobs.some(j => j.stage !== "failed")) timer = setTimeout(refresh, 2000);
  } catch (e) { say(e.message); timer = setTimeout(refresh, 5000); }
}
/** Seconds until the song at a place in the queue begins. */
const until = at => (watch.song && watch.running ? watch.song.duration - watch.at() : 0) + next.slice(0, at).reduce((sum, s) => sum + (s.duration || 240) + 20, 0);
function lineUp(jobs) {
  $("#queue").hidden = !next.length;
  const wait = next.map((s, i) => Math.round(until(i) / 60)), now = JSON.stringify([next, wait, jobs.map(j => [j.id, j.left && Math.ceil(j.left / 60)])]);
  if (now !== queued) {
    queued = now;
    $("#queue ol").replaceChildren(...next.map((s, i) => {
      const job = jobs.find(j => j.id === s.id), who = people(s.singers);
      const when = !s.ready ? job?.left ? remaining(job.left) : t("still being prepared") : wait[i] < 1 ? t("in a moment") : t("in about {0} min", wait[i]);
      const row = el("li", { className: s.mine ? "mine" : "" }, el("div", {}, el("strong", { textContent: name(s) }), el("small", { textContent: [who, when].filter(Boolean).join(" · ") })),
        el("button", { className: "vote", ariaPressed: String(s.voted), ariaLabel: t("Vote for {0}", name(s)), textContent: "👍 " + (s.votes || ""), onclick: () => change(`next/${s.id}/vote`, {}) }));
      if (s.mine || hostKey) row.append(el("span", { className: "key" }, el("b", { textContent: t("Key") }), " ",
        ...[-1, 1].map(d => el("button", { textContent: d < 0 ? "−" : "+", ariaLabel: d < 0 ? t("Lower") : t("Higher"), disabled: Math.abs(s.key + d) > 6, onclick: () => change(`next/${s.id}/key`, { key: s.key + d }, "PUT") })),
        el("button", { className: "quiet", textContent: t("Remove"), onclick: () => change("next/" + s.id, null, "DELETE") }),
        hostKey && i ? el("button", { className: "quiet", textContent: t("Move to the top"), onclick: () => change(`next/${s.id}/first`, {}) }) : ""));
      row.querySelector(".key button")?.after(el("output", { textContent: signed(s.key) }));
      return row;
    }));
  }
  const top = next.find(s => s.ready);
  $("#turn").hidden = !top?.mine;
  if (top?.mine) { $("#turn").textContent = t("You're next! Get ready for “{0}”.", name(top)); if (first !== top.id && navigator.userActivation?.hasBeenActive) navigator.vibrate?.([80, 60, 80]); }
  first = top?.mine ? top.id : null;
}
setInterval(() => { if (next.length && !document.hidden) refresh(); }, 30000);
uploads($("#add"), say, d => pick(d.id));      // who adds a song wants to sing it

/* ---------- the host's remote control ---------- */
const press = (what, value = 0) => api("control", { do: what, value }).catch(e => say(e.message));
let touched = 0;      // while a slider is being moved, the main screen doesn't move it back
if (hostKey) {
  $("#host").hidden = false;
  for (const [id, what] of [["again", "again"], ["play", "toggle"], ["skip", "skip"], ["back", "back"]]) $("#h-" + id).onclick = () => press(what);
  $("#host .key").onclick = e => e.target.value && e.target.tagName === "BUTTON" && press("key", +e.target.value);
  for (const what of ["music", "voice"]) $("#h-" + what).oninput = e => { touched = performance.now(); clearTimeout(press[what]); press[what] = setTimeout(() => press(what, +e.target.value), 80); };
}
function control(d) {
  if (!hostKey) return;
  $("#h-play").innerHTML = `<svg viewBox="0 0 24 24"><path d="${d.playing ? "M6 4h4v16H6zM14 4h4v16h-4z" : "M7 4v16l13-8z"}"/></svg>`;
  $("#h-key").textContent = signed(d.key || 0);
  if (d.id && performance.now() - touched > 1500) { $("#h-music").value = d.music; $("#h-voice").value = d.voice; }
}
control({});

$("#cheer").append(...["👏", "❤️", "🔥", "😂", "🎉", "🤘", "🐱", "🍅"].map(x => el("button", { textContent: x, onclick: () => { navigator.vibrate?.(15); api("react", { emoji: x }).catch(e => say(e.message)); } })));

/* ---------- the main screen, here too ---------- */
const stage = $("#stage"), watch = new Watch(stage, api, song => {
  $("#live").hidden = !song;
  $("#now").textContent = song ? name(song) : "";
  lineUp([]);
  if (!song) return;
  $("#live-song").textContent = name(song); $("#live-artist").textContent = song.artist || "";
  const img = $("#live img"); img.hidden = !song.cover; if (song.cover) img.src = `/media/${song.id}/cover.jpg`;
});
function look(on) {
  if (on === !stage.hidden) return;
  stage.hidden = !on; $("#home").hidden = on; document.body.classList.toggle("watching", on);
  if (on) { watch.start(); $("#back").focus({ preventScroll: true }); }
  else { watch.stop(); if (document.fullscreenElement) document.exitFullscreen(); }
}
// The phone's own back gesture leaves the picture, too.
$("#along").onclick = () => { history.pushState({ watching: true }, ""); look(true); };
$("#back").onclick = () => history.state?.watching ? history.back() : look(false);
addEventListener("popstate", () => look(!!history.state?.watching));
if (history.state?.watching) look(true);
$("#full").hidden = !document.documentElement.requestFullscreen;
$("#full").onclick = async () => {
  if (document.fullscreenElement) return document.exitFullscreen();
  try { await document.documentElement.requestFullscreen({ navigationUI: "hide" }); await screen.orientation.lock("landscape"); } catch { /* not on this phone */ }
};

const news = new EventSource("/api/events");
news.onmessage = e => {
  const d = JSON.parse(e.data);
  if (d.type === "show") { watch.follow(d); $("#live-state").textContent = d.singers?.length ? t("On stage now: {0}", people(d.singers)) : t("On stage now"); control(d); }
  else if (d.type === "control") return;
  else if (d.type === "react") { if (watch.open) watch.party.emoji(d.emoji); }
  else refresh();
};
news.onopen = () => { refresh(); watch.catchUp(); api("show").then(control, () => { }); };
