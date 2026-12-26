/* Timing lyrics by hand: the song plays, and somebody presses a key whenever a line begins. */
import { el } from "./songbook.js";
const AHEAD = 4;      // seconds of song before the first line, to get into the rhythm

export class Taps {
  /** `player` has time() of the song, start(at), end() and save(lines). */
  constructor(root, player) {
    Object.assign(this, { root, player, on: false, list: root.querySelector("ol"), error: root.querySelector("#tap-error") });
    root.addEventListener("pointerdown", e => { if (!e.target.closest("button")) this.tap(); });
    root.querySelector("#tap-back").onclick = () => this.back();
    root.querySelector("#tap-stop").onclick = () => this.stop();
    root.querySelector("#tap-done").onclick = () => this.save();
  }
  begin(lines, from) {
    this.lines = lines.map(l => ({ text: l.text, start: l.start, end: l.end, tapped: false }));
    this.was = lines; this.from = this.at = from; this.on = true; this.root.hidden = false; this.error.textContent = "";
    this.show(); this.player.start(lines[from].start - AHEAD);
  }
  show() {
    this.list.replaceChildren(...[-1, 0, 1, 2].map(d => el("li", { className: d ? "" : "due", textContent: this.lines[this.at + d]?.text ?? " " })));
    this.root.querySelector("#tap-done").disabled = this.at === this.from;
  }
  tap() {
    const l = this.lines[this.at], t = this.player.time();
    if (!this.on || !l || this.busy || this.at > this.from && t < this.lines[this.at - 1].start + .3) return;      // a double press
    const long = this.was[this.at].end - this.was[this.at].start;
    Object.assign(l, { start: t, end: t + long, tapped: true });
    this.at++; this.list.classList.remove("hit"); void this.list.offsetWidth; this.list.classList.add("hit");
    this.show();
    if (this.at === this.lines.length) this.save();
  }
  /** Takes the last tap back and plays the song from shortly before it. */
  back() {
    if (this.busy) return;
    if (this.at > this.from) { this.at--; const { start, end } = this.was[this.at]; Object.assign(this.lines[this.at], { tapped: false, start, end }); }
    const before = this.lines[this.at - 1];
    this.show(); this.player.start(Math.max(before ? before.start : 0, this.lines[this.at].start - AHEAD, 0));
  }
  async save() {
    if (this.busy) return;
    if (this.at === this.from) return this.stop();
    this.busy = true; this.error.textContent = "";
    try { await this.player.save(this.lines); this.stop(); } catch (e) { this.error.textContent = e.message; } finally { this.busy = false; }
  }
  stop() { this.on = false; this.root.hidden = true; this.player.end(); }
  key(e) {
    if (e.key === " " || e.key === "Enter" && e.target.tagName !== "BUTTON") { e.preventDefault(); if (!e.repeat) this.tap(); }
    else if (e.key === "Backspace") { e.preventDefault(); this.back(); }
    else if (e.key === "Escape") this.stop();
  }
}
