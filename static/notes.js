/* Draws what to play or sing. Everything moves from right to left, and is due when it reaches the yellow line. */
import { t } from "./i18n.js";
const SPOT = "#ffc531", TEXT = "#eef4ef", QUIET = "#9db7b8", LINE = "#2b4d57", RAISED = "#14323b";
const LANES = { cymbals: [() => t("Cymbals"), "#ffc531"], toms: [() => t("Toms"), "#c9a4ff"], snare: [() => t("Snare"), "#ff8f70"], kick: [() => t("Kick"), "#6fd3c7"] };
const NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
/* Frets from the lowest string to the highest, -1 is not played. The usual open chords, and barre chords for the rest. */
const OPEN = { C: [-1, 3, 2, 0, 1, 0], D: [-1, -1, 0, 2, 3, 2], E: [0, 2, 2, 1, 0, 0], G: [3, 2, 0, 0, 0, 3], A: [-1, 0, 2, 2, 2, 0], Am: [-1, 0, 2, 2, 1, 0], Dm: [-1, -1, 0, 2, 3, 1], Em: [0, 2, 2, 0, 0, 0] };
export function frets(name) {
  if (OPEN[name]) return OPEN[name];
  const minor = name.endsWith("m"), root = NAMES.indexOf(minor ? name.slice(0, -1) : name), onE = (root + 8) % 12, onA = (root + 3) % 12;
  return onE <= onA ? [0, 2, 2, minor ? 0 : 1, 0, 0].map(f => f + onE) : [-1, 0, 2, 2, minor ? 1 : 2, 0].map(f => f < 0 ? f : f + onA);
}
/** The chord in a key that is `by` semitones higher. */
export function moved(name, by) {
  const minor = name.endsWith("m"), root = NAMES.indexOf(minor ? name.slice(0, -1) : name);
  return NAMES[((root + by) % 12 + 12) % 12] + (minor ? "m" : "");
}
/** The first entry that is not over at a moment. They are sorted by time. */
function first(list, end) { let a = 0, b = list.length; while (a < b) { const m = (a + b) >> 1; if (end(list[m])) b = m; else a = m + 1; } return a; }

export class Notes {
  constructor(canvas, kit) { this.canvas = canvas; this.kit = kit; this.pen = canvas.getContext("2d"); this.data = null; }
  set(data) { this.data = data; this.kit?.set(data); }
  /** `lesson` is the part, `key` how far the song was moved, `loop` what is repeated. */
  draw(now, lesson, key, loop) {
    const c = this.canvas, sharp = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight, pen = this.pen;
    if (c.width !== Math.round(w * sharp) || c.height !== Math.round(h * sharp)) { c.width = Math.round(w * sharp); c.height = Math.round(h * sharp); }
    pen.setTransform(sharp, 0, 0, sharp, 0, 0); pen.clearRect(0, 0, w, h);
    if (!this.data || w < 50 || h < 40) return;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize), line = lesson === "drums" ? Math.max(5.6 * rem, w * .16) : w * .18;
    if (lesson === "drums" && this.kit?.on) return this.kit.draw(pen, w, h, rem, now);
    const view = { w, h, rem, line, now, key, wide: (w - line) / (lesson === "drums" ? 3.5 : lesson === "voice" ? 5 : 8) };
    view.x = at => line + (at - now) * view.wide; view.from = now - line / view.wide; view.to = now + (w - line) / view.wide;
    const some = lesson === "drums" ? Object.values(this.data.drums).some(l => l.length) : this.data[lesson === "guitar" ? "chords" : "voice"].length;
    if (!some) { this.text(t("No notes were found for this part."), w / 2, h / 2, 1.2 * rem, QUIET, "center"); return; }
    this[lesson](view);
    if (loop) {
      const a = Math.max(0, view.x(loop.from)), b = loop.to ? Math.min(w, view.x(loop.to)) : w, top = lesson === "guitar" ? h * .68 : 0;
      pen.fillStyle = "#0b2027b0"; if (a > 0) pen.fillRect(0, top, Math.min(a, w), h - top); if (b < w) pen.fillRect(Math.max(0, b), top, w, h - top);
      pen.fillStyle = SPOT; for (const at of [loop.from, loop.to]) if (at !== undefined) pen.fillRect(view.x(at) - 1, top, 2, h - top);
    }
  }
  text(text, x, y, size, color = TEXT, align = "left", weight = 700) {
    const pen = this.pen;
    pen.font = `${weight} ${size}px Bricolage, system-ui, sans-serif`; pen.textAlign = align; pen.textBaseline = "middle"; pen.fillStyle = color; pen.fillText(text, x, y);
  }
  box(x, y, w, h, r, color) { const pen = this.pen; pen.fillStyle = color; pen.beginPath(); pen.roundRect(x, y, Math.max(1, w), h, r); pen.fill(); }
  due(v, top = 0) { this.pen.fillStyle = SPOT; this.pen.fillRect(v.line - 1.5, top, 3, v.h - top); }

  drums(v) {
    const { pen } = this, names = Object.keys(LANES), high = v.h / names.length;
    this.due(v);
    names.forEach((name, i) => {
      const [label, color] = LANES[name], hits = this.data.drums[name], y = high * (i + .5), size = Math.min(high * .36, v.rem * 1.7, v.w * .034);
      pen.fillStyle = LINE; pen.fillRect(0, y - .5, v.w, 1);
      let last = 9;
      for (let k = first(hits, n => n[0] > v.from); k < hits.length && hits[k][0] < v.to; k++) {
        const [at, loud] = hits[k], x = v.x(at), r = size * (.55 + .45 * loud), past = at < v.now;
        if (past) last = v.now - at;
        pen.globalAlpha = past ? .25 : 1;
        if (name === "cymbals") { pen.strokeStyle = color; pen.lineWidth = r * .36; pen.lineCap = "round"; pen.beginPath(); pen.moveTo(x - r * .6, y - r * .6); pen.lineTo(x + r * .6, y + r * .6); pen.moveTo(x + r * .6, y - r * .6); pen.lineTo(x - r * .6, y + r * .6); pen.stroke(); }
        else { pen.fillStyle = color; pen.beginPath(); pen.arc(x, y, r * .8, 0, 7); pen.fill(); }
      }
      pen.globalAlpha = Math.max(0, 1 - last / .15);      // a ring where something was just struck
      pen.strokeStyle = color; pen.lineWidth = 4; pen.beginPath(); pen.arc(v.line, y, size * (1 + last * 3), 0, 7); pen.stroke(); pen.globalAlpha = 1;
      const wide = Math.min(v.line - size * 1.5, 5.4 * v.rem), tall = Math.min(2 * v.rem, high - 2);
      this.box(0, y - tall / 2, wide, tall, Math.min(6, tall / 3), RAISED); this.text(label(), wide / 2, y, Math.min(v.rem, wide / 5.2, tall * .72), color, "center");
    });
  }

  voice(v) {
    const { pen } = this, all = this.data.voice, sorted = all.map(n => n[2]).sort((a, b) => a - b), pick = p => sorted[Math.floor((sorted.length - 1) * p)];
    const low = pick(.04) - 2, high = Math.max(pick(.96) + 2, low + 12), step = v.h / (high - low + 1), y = n => v.h - (Math.min(high, Math.max(low, n)) - low + 1) * step;
    for (let n = low; n <= high; n++) if ((n + v.key + 120) % 12 === 0) { pen.fillStyle = LINE; pen.fillRect(0, y(n) + step / 2, v.w, 1); this.text("C", .2 * v.rem, y(n) + step / 2 - v.rem * .7, .85 * v.rem, QUIET); }
    this.due(v);
    for (let k = first(all, n => n[1] > v.from); k < all.length && all[k][0] < v.to; k++) {
      const [a, b, n] = all[k], on = v.now >= a && v.now < b, tall = Math.max(7, step * .9);
      pen.globalAlpha = b < v.now ? .3 : 1;
      this.box(v.x(a), y(n) + step / 2 - tall / 2, (b - a) * v.wide - 2, tall, tall / 2, on ? SPOT : "#6fd3c7"); pen.globalAlpha = 1;
      if (on) this.text(NAMES[((n + v.key) % 12 + 12) % 12], v.line - v.rem * .6, y(n) + step / 2, 1.5 * v.rem, SPOT, "right", 800);
    }
  }

  guitar(v) {
    const { pen } = this, all = this.data.chords, top = v.h * .68, lane = v.h - top, now = first(all, n => n[1] > v.now), name = k => moved(all[k][2], v.key);
    pen.fillStyle = RAISED; pen.fillRect(0, top, v.w, lane);
    for (let k = first(all, n => n[1] > v.from); k < all.length && all[k][0] < v.to; k++) {
      const [a, b] = all[k], on = v.now >= a && v.now < b, x = v.x(a), wide = (b - a) * v.wide;
      pen.globalAlpha = b < v.now ? .3 : 1;
      this.box(x + 1, top + 4, wide - 3, lane - 8, 6, on ? SPOT : LINE); if (x + wide > 2.6 * v.rem) this.text(name(k), Math.max(x, 0) + .5 * v.rem, top + lane / 2, Math.min(lane * .5, 1.6 * v.rem), on ? "#1d1600" : TEXT); pen.globalAlpha = 1;
    }
    this.due(v, top);
    const size = Math.min(top * .95, v.w / (v.w < 32 * v.rem ? 2 : 4.2)), count = Math.min(4, Math.floor(v.w / size));      // the chord of now, and what comes next
    for (let i = 0; i < count && now + i < all.length; i++) {
      const on = i === 0 && all[now][0] <= v.now;
      pen.globalAlpha = on ? 1 : .62; this.shape(name(now + i), (v.w - count * size) / 2 + i * size, 0, size, on ? SPOT : TEXT); pen.globalAlpha = 1;
    }
  }
  /** A chord as the left hand sees it: six strings, the lowest on the left. */
  shape(name, x, y, size, color) {
    const { pen } = this, f = frets(name), used = f.filter(n => n > 0), base = Math.max(...used) > 4 ? Math.min(...used) : 1, gap = size * .1, left = x + size * .28, top = y + size * .34, deep = size * .145;
    this.text(name, x + size * .53, y + size * .11, size * .19, color, "center", 800);
    pen.strokeStyle = QUIET; pen.lineWidth = Math.max(1, size * .008);
    for (let s = 0; s < 6; s++) { pen.beginPath(); pen.moveTo(left + s * gap, top); pen.lineTo(left + s * gap, top + 4 * deep); pen.stroke(); }
    for (let n = 0; n < 5; n++) { pen.lineWidth = n === 0 && base === 1 ? size * .03 : Math.max(1, size * .008); pen.beginPath(); pen.moveTo(left, top + n * deep); pen.lineTo(left + 5 * gap, top + n * deep); pen.stroke(); }
    if (base > 1) this.text(String(base), left - gap * .8, top + deep / 2, size * .085, TEXT, "right");
    f.forEach((n, s) => {
      if (n > 0) { pen.fillStyle = color; pen.beginPath(); pen.arc(left + s * gap, top + (n - base + .5) * deep, gap * .42, 0, 7); pen.fill(); }
      else this.text(n ? "×" : "○", left + s * gap, top - size * .06, size * .075, QUIET, "center");
    });
  }
}
