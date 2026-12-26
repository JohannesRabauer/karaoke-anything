/* The songbook on every device: finding, sorting and starring songs. Stars belong to the device, not to the party. */
import { lang, t } from "./i18n.js";
export const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
export const name = s => s.track || s.title;
export const cover = s => s.cover ? el("img", { src: `/media/${s.id}/cover.jpg`, alt: "", loading: "lazy" }) : el("i", { className: "nocover", textContent: "♪" });
/** One song of the book: a row on a phone, a card on bigger screens. With `href`, all of it can be clicked. */
export function card(s, href, time, ...buttons) {
  const title = name(s);
  return el("li", {}, el("div", { className: "pic" }, cover(s), el("time", { textContent: time })),
    el("div", { className: "what" }, el("strong", { title }, href ? el("a", { href, textContent: title }) : title), el("small", { textContent: s.artist || "" })), ...buttons);
}
const ICONS = { remove: "M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10 11v5M14 11v5", top: "M12 20V8M6 13l6-6 6 6M5 4h14" };
export function iconButton(icon, label, onclick, className = "") {
  const b = el("button", { type: "button", className: "icon " + className, ariaLabel: label, title: label, onclick });
  b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[icon]}"/></svg>`;
  return b;
}
/** "Anna & Ben", or nothing if nobody gave a name. */
export const people = singers => singers?.length ? new Intl.ListFormat(lang, { type: "conjunction" }).format(singers) : "";
export const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
/** "Anna: Greensleeves" */
export const entry = s => (people(s.singers) ? people(s.singers) + ": " : "") + name(s);

const read = (k, d) => { try { return JSON.parse(localStorage.getItem("karaoke." + k)) ?? d; } catch { return d; } };
const write = (k, v) => localStorage.setItem("karaoke." + k, JSON.stringify(v));
const abc = new Intl.Collator(lang, { sensitivity: "base", numeric: true });
const ORDERS = {
  added: [() => t("Newest first"), () => 0],
  sung: [() => t("Most sung"), (a, b) => b.sung - a.sung],
  track: [() => t("By title"), (a, b) => abc.compare(name(a), name(b))],
  artist: [() => t("By artist"), (a, b) => !a.artist - !b.artist || abc.compare(a.artist || "", b.artist || "") || abc.compare(name(a), name(b))],
};

export class Songbook {
  /** Puts the tools into `tools` and calls `draw(songs)` with what is to be shown. */
  constructor(tools, draw) {
    this.songs = []; this.draw = draw; this.stars = new Set(read("stars", []));
    this.find = el("input", { type: "search", autocomplete: "off", placeholder: t("Find a song"), ariaLabel: t("Find a song"), oninput: () => this.show() });
    this.order = el("select", { ariaLabel: t("Sort"), onchange: () => { write("order", this.order.value); this.show(); } }, ...Object.entries(ORDERS).map(([value, [text]]) => el("option", { value, textContent: text() })));
    this.order.value = read("order", "added") in ORDERS ? read("order", "added") : "added";
    this.language = el("select", { ariaLabel: t("Language"), onchange: () => this.show() });
    this.only = el("button", { type: "button", className: "star", textContent: "★ " + t("Favourites"), ariaPressed: "false", onclick: () => { this.only.ariaPressed = String(this.only.ariaPressed !== "true"); this.show(); } });
    this.tools = tools; tools.className = "tools"; tools.append(this.find, el("div", {}, this.order, this.language, this.only));
  }
  set(songs) {
    this.songs = songs;
    this.tools.hidden = songs.length < 6;
    const codes = [...new Set(songs.map(s => s.language).filter(Boolean))].sort(), names = new Intl.DisplayNames(lang, { type: "language" });
    const known = codes.join(); this.language.hidden = codes.length < 2;
    if (known !== this.known) { const was = this.language.value; this.known = known; this.language.replaceChildren(el("option", { value: "", textContent: t("All languages") }), ...codes.map(c => el("option", { value: c, textContent: names.of(c) }))); this.language.value = codes.includes(was) ? was : ""; }
    this.show();
  }
  show() {
    const find = this.find.value.trim().toLowerCase().split(/\s+/), only = this.only.ariaPressed === "true" && !this.tools.hidden, code = this.language.value;
    const some = this.songs.filter(s => (!only || this.stars.has(s.id)) && (!code || s.language === code) && find.every(w => `${name(s)} ${s.artist || ""} ${s.title}`.toLowerCase().includes(w)));
    this.draw(some.sort(ORDERS[this.order.value][1]));
  }
  /** The star of one song. */
  star(s) {
    const b = el("button", { type: "button", className: "star", textContent: "★", ariaLabel: t("Favourite: {0}", name(s)), ariaPressed: String(this.stars.has(s.id)) });
    b.onclick = () => { const on = !this.stars.delete(s.id); if (on) this.stars.add(s.id); write("stars", [...this.stars]); b.ariaPressed = String(on); if (this.only.ariaPressed === "true") this.show(); };
    return b;
  }
}

/** A name field that this device remembers. */
export function singer(input) {
  input.value = read("singer", ""); input.maxLength = 24;
  input.onchange = () => write("singer", input.value.trim());
  return () => input.value.trim();
}
