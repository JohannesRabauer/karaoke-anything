/* Draws the lyrics: which line is up, how far each word is sung, and the bouncing ball. */
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const LEAD = 4, HOLD = .6, BREAK = 6;
const PARTS = new Intl.Segmenter();

export class Words {
  /** `root` holds everything, `box` gets the lines, `ball` bounces, `count` has three dots for long breaks. */
  constructor({ root, box, ball, count }) { Object.assign(this, { root, box, ball, count, lines: [], up: [], view: null }); }
  set({ lines, language }) {
    this.lines = lines; this.language = language;
    // A line stays up until the next one is about to be sung; in long breaks the screen is cleared.
    this.up = lines.map((l, i) => {
      const prev = lines[i - 1], next = lines[i + 1];
      const gap = prev ? l.start - prev.end : l.start;
      const from = gap > BREAK ? l.start - LEAD : prev ? Math.max(prev.end, Math.min(prev.end + HOLD, l.start - .25)) : 0;
      return { from, count: gap > BREAK, until: next && next.start - l.end <= BREAK ? Infinity : l.end + 1.5 };
    });
    this.view = null;
  }
  clear() { this.set({ lines: [] }); this.box.replaceChildren(); this.ball.className = ""; this.count.className = ""; }
  /** Call when the size or the style has changed. */
  refresh() { this.view = null; }
  /** Index of the line on screen, or -1. */
  get line() { return this.view?.i ?? -1; }

  node(l, style) {
    const d = el("div", { className: "lyric", lang: this.language });
    l.words.forEach((w, i) => {
      const s = el("span", { className: "w", textContent: w.t }); s.dataset.t = w.t;
      s.style.setProperty("--h", (i * 67 + l.n * 40) % 360); s.style.setProperty("--r", `${(i * 37 + l.n * 11) % 9 - 4}deg`);
      if (style === "hop") s.replaceChildren(...[...PARTS.segment(w.t)].map(c => {
        const q = el("span", { className: "ch", textContent: c.segment }); q.at = w.c[c.index] ?? w.s;
        q.style.setProperty("--h", (i * 67 + c.index * 24) % 360); q.style.setProperty("--r", c.index % 2 ? "9deg" : "-9deg"); return q;
      }));
      d.append(i ? " " : "", s);
    });
    return d;
  }
  show(i, style) {
    const ls = this.lines;
    this.box.replaceChildren();
    this.view = { i };
    if (i < 0) return;
    this.box.append(this.node(ls[i], style));
    if (ls[i + 1] && this.up[i].until === Infinity) this.box.append(this.node(ls[i + 1], style));
    const pen = document.createElement("canvas").getContext("2d");
    pen.font = "800 100px Bricolage, system-ui, sans-serif";
    this.view.words = [...this.box.firstChild.querySelectorAll(".w")].map((node, k) => {
      const w = ls[i].words[k], full = pen.measureText(w.t).width || 1;
      const stops = [...w.c.map((t, n) => [t, pen.measureText(w.t.slice(0, n)).width / full]), [w.e, 1]];
      return { ...w, node, stops, x: node.offsetLeft + node.offsetWidth / 2, y: node.offsetTop + node.offsetHeight * .16 };
    });
  }
  draw(t, style) {
    const ls = this.lines, up = this.up;
    let i = -1;
    while (i + 1 < ls.length && up[i + 1].from <= t) i++;
    if (i >= 0 && t > up[i].until) i = -1;
    if (!this.view || this.view.i !== i) this.show(i, style);
    const left = i >= 0 && up[i].count ? ls[i].start - t : 0;
    this.count.className = left > 0 ? "show" : "";
    [...this.count.children].forEach((d, k) => d.className = left < 3 - k ? "off" : "");
    if (i < 0) { this.ball.className = ""; return; }
    for (const w of this.view.words) {
      const p = style === "fill" ? progress(w, t) : +(t >= w.s);
      w.node.style.setProperty("--p", (p * 100).toFixed(1) + "%");
      w.node.classList.toggle("done", p >= 1);
      w.node.classList.toggle("on", t >= w.s && t < w.e);
      if (style === "hop") for (const q of w.node.children) q.classList.toggle("hit", t >= q.at);
    }
    if (style === "ball") this.bounce(this.view.words, t);
  }
  bounce(ws, t) {
    const size = parseFloat(getComputedStyle(this.root).fontSize);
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
    this.ball.className = "show";
    const land = from ? Math.max(0, 1 - (t - from.s) / .13) : 0;      // squash on landing
    this.ball.style.transform = `translate(${x}px,${y}px) scale(${1 + .35 * land},${1 - .35 * land})`;
  }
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
