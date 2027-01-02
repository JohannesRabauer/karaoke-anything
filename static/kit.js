/* Somebody's own drum kit: every drum where it really stands, and the notes fall onto it from above. */
import { t } from "./i18n.js";
import { el } from "./songbook.js";
/* For each piece: its name, color, place from the left and from the top (0 to 1), and size. Seen from the drummer's seat. */
const PIECES = {
  hihat: [() => t("Hi-hat"), "#ffc531", .15, .6, 1], crash: [() => t("Crash"), "#ffa24d", .28, .36, 1.15], ride: [() => t("Ride"), "#ffe9a8", .85, .5, 1.25],
  tom1: [() => t("Tom {0}", 1), "#c9a4ff", .44, .42, .9], tom2: [() => t("Tom {0}", 2), "#b184f5", .6, .42, 1], tom3: [() => t("Tom {0}", 3), "#9a66e8", .74, .78, 1.2],
  snare: [() => t("Snare"), "#ff8f70", .31, .78, 1.1], kick: [() => t("Kick"), "#6fd3c7", .52, .85, 1.5],
};
const TOMS = ["tom1", "tom2", "tom3"], AHEAD = 2;      // seconds that a note is seen falling for
/* If a cymbal is missing, the one that is most like it is hit instead. */
const INSTEAD = { hh: ["hihat", "ride", "crash"], ride: ["ride", "hihat", "crash"], crash: ["crash", "ride", "hihat"] };

/** Which piece plays what: {piece: [[seconds, size]]}. The toms with the highest sound go to the first tom. */
export function spread(drums, has) {
  const out = {}, give = (piece, n) => piece && (out[piece] ||= []).push(n), toms = TOMS.filter(has);
  for (const n of drums.cymbals) give(INSTEAD[n[2] || "hh"].find(has), n);
  for (const name of ["snare", "kick"]) if (has(name)) for (const n of drums[name]) give(name, n);
  const tones = drums.toms.map(n => n[2] || 0).filter(Boolean).sort((a, b) => a - b), low = tones[Math.floor(tones.length * .1)], high = tones[Math.floor(tones.length * .9)];
  for (const n of drums.toms) {
    const apart = high > low * 1.3 && n[2], place = apart ? Math.log(high / n[2]) / Math.log(high / low) : 0;
    give(toms[Math.min(toms.length - 1, Math.max(0, Math.floor(place * toms.length)))], n);
  }
  return out;
}

export class Kit {
  /** `tools` gets the buttons for arranging the kit on `canvas`. */
  constructor(canvas, tools) {
    let saved; try { saved = JSON.parse(localStorage.getItem("karaoke.kit")); } catch { }
    this.canvas = canvas; this.tools = tools; this.on = !!saved?.on; this.arranging = false; this.places = {}; this.data = null;
    for (const [id, [, , x, y]] of Object.entries(PIECES)) {
      const p = saved?.places?.[id], inside = n => typeof n === "number" && n >= 0 && n <= 1;
      this.places[id] = p && inside(p.x) && inside(p.y) ? { x: p.x, y: p.y, off: !!p.off } : { x, y, off: false };
    }
    this.names = el("div", { className: "pieces" }, ...Object.keys(PIECES).map(id => el("button", { type: "button", value: id, textContent: PIECES[id][0](), onclick: () => { this.places[id].off = !this.places[id].off; this.keep(); } })));
    tools.append(el("p", { textContent: t("Drag each drum to where yours stands. Tap a name to add or remove it.") }), this.names,
      el("div", {}, el("button", { type: "button", textContent: t("Reset"), onclick: () => { for (const [id, [, , x, y]] of Object.entries(PIECES)) this.places[id] = { x, y, off: false }; this.keep(); } }),
        el("button", { type: "button", className: "main", textContent: t("Done"), onclick: () => this.arrange(false) })));
    let held = null;
    canvas.addEventListener("pointerdown", e => {
      if (!this.arranging) return;
      const { x, y, w, h } = this.at(e), far = id => Math.hypot(this.places[id].x * w - x, (this.places[id].y * h - y) * 1.4), near = this.pieces().sort((a, b) => far(a) - far(b))[0];
      if (!near || far(near) > this.size(w, h, near) * 1.5) return;
      held = { id: near, x: this.places[near].x - x / w, y: this.places[near].y - y / h }; canvas.setPointerCapture(e.pointerId); e.preventDefault();
    });
    canvas.addEventListener("pointermove", e => {
      if (!held) return;
      const { x, y, w, h } = this.at(e), within = (n, a, b) => Math.min(b, Math.max(a, n));
      Object.assign(this.places[held.id], { x: within(held.x + x / w, .04, .96), y: within(held.y + y / h, .15, .95) });
    });
    for (const end of ["pointerup", "pointercancel"]) canvas.addEventListener(end, () => { if (held) { held = null; this.keep(); } });
    this.keep();
  }
  at(e) { const b = this.canvas.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top, w: b.width, h: b.height }; }
  pieces() { return Object.keys(PIECES).filter(id => !this.places[id].off); }
  size(w, h, id) { return Math.min(w * .075, h * .13) * PIECES[id][4]; }
  keep() {
    try { localStorage.setItem("karaoke.kit", JSON.stringify({ on: this.on, places: this.places })); } catch { }
    for (const b of this.names.children) b.setAttribute("aria-pressed", !this.places[b.value].off);
    this.set(this.data);
  }
  set(data) { this.data = data; this.parts = data ? spread(data.drums, id => !this.places[id].off) : {}; }
  arrange(on) { this.arranging = on; this.tools.hidden = !on; this.canvas.parentNode.classList.toggle("arranging", on); }

  /** `pen` draws `w` by `h` pixels. */
  draw(pen, w, h, rem, now) {
    for (const id of this.pieces().sort((a, b) => this.places[a].y - this.places[b].y)) {
      const [name, color] = PIECES[id], x = this.places[id].x * w, y = this.places[id].y * h, r = this.size(w, h, id), hits = this.parts[id] || [], cymbal = id in { hihat: 1, crash: 1, ride: 1 };
      let a = 0, b = hits.length;      // the first note that is not long over
      while (a < b) { const m = (a + b) >> 1; if (hits[m][0] > now - .2) b = m; else a = m + 1; }
      const struck = hits[a] && hits[a][0] <= now ? 1 - (now - hits[a][0]) / .2 : 0, flat = id === "kick" ? .95 : cymbal ? .34 : .5;
      if (!this.arranging) { pen.globalAlpha = .18; pen.fillStyle = color; pen.fillRect(x - 1, 0, 2, y); }
      pen.globalAlpha = .25 + .75 * struck; pen.fillStyle = color; pen.beginPath(); pen.ellipse(x, y, r * (1 + .12 * struck), r * flat * (1 + .12 * struck), 0, 0, 7); pen.fill();
      pen.globalAlpha = 1; pen.strokeStyle = color; pen.lineWidth = cymbal ? 3 : 5; pen.stroke();
      if (cymbal) { pen.fillStyle = color; pen.beginPath(); pen.ellipse(x, y, r * .16, r * .09, 0, 0, 7); pen.fill(); }
      const size = Math.min(rem * .95, r * .5);
      pen.font = `700 ${size}px Bricolage, system-ui, sans-serif`; pen.textAlign = "center"; pen.textBaseline = "middle"; pen.lineWidth = size * .3; pen.strokeStyle = "#0b2027";
      const low = Math.min(h - size * .6, y + (id === "kick" ? 0 : r * flat + size * .8)); pen.strokeText(name(), x, low); pen.fillStyle = "#eef4ef"; pen.fillText(name(), x, low);
    }
    if (this.arranging) return;
    for (const id of this.pieces()) {      // on top of all drums, so that none is hidden
      const color = PIECES[id][1], x = this.places[id].x * w, y = this.places[id].y * h, r = this.size(w, h, id);
      for (const [at, loud] of this.parts[id] || []) {
        if (at <= now) continue;
        const up = y - (at - now) / AHEAD * h;
        if (up < -r) break;
        const wide = r * (.45 + .4 * loud), tall = Math.max(5, r * .17);
        pen.fillStyle = color; pen.beginPath(); pen.roundRect(x - wide, up - tall, 2 * wide, 2 * tall, tall); pen.fill(); pen.lineWidth = 1.5; pen.strokeStyle = "#0b2027"; pen.stroke();
      }
    }
  }
}
