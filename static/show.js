/* Stage shows drawn on canvas. Each scene gets the time and what the music is doing:
   m = { bass, mid, high, voice (all 0..1), pulse (1 on a beat, fading to 0), beats, line } */
const TAU = Math.PI * 2;
const { sin, cos, max, min, abs, floor, random, hypot } = Math;
const mix = (a, b, u) => a + (b - a) * u;
const hash = n => { const x = sin(n * 127.1 + 11.7) * 43758.5453; return x - floor(x); };

/* ---------- listening ---------- */
/** Follows the beats of a song. `times` are its beats in seconds; without them the show finds its own pace. */
export class Rhythm {
  m = { bass: 0, mid: 0, high: 0, voice: 0, pulse: 0, beats: 0, beat: 0, line: 0 };
  times = [];
  /** Which beat it is at `t`, with fractions: 7.5 is halfway from beat 7 to beat 8. */
  at(t) {
    const b = this.times, n = b.length;
    let lo = 0, hi = n - 1;
    while (hi - lo > 1) { const k = (lo + hi) >> 1; b[k] <= t ? lo = k : hi = k; }
    const beat = lo + (t - b[lo]) / (b[hi] - b[lo]);
    // In very fast songs everybody moves on every second beat. That also keeps the lights well below strobing.
    return (b[n - 1] - b[0]) / (n - 1) < .37 ? beat / 2 : beat;
  }
  step(t, dt) {
    const m = this.m, was = m.beats;
    m.pulse = max(0, m.pulse - dt * 3.2);
    if (this.times.length < 8) return m.beat += dt * 1.9, false;
    m.beat = this.at(t); m.beats = floor(m.beat);
    if (m.beats === was + 1) m.pulse = 1;
    return true;
  }
  /** For a phone that shows the song without hearing it: the music is imagined from beats and lyrics. */
  imagine(t, dt, singing) {
    const m = this.m;
    this.step(t, dt);
    m.bass = .3 + .4 * m.pulse; m.mid = .4; m.high = .3;
    m.voice = mix(m.voice, singing ? .45 + .35 * abs(sin(t * 8)) : 0, min(1, dt * 18));
    return m;
  }
}
export class Ears extends Rhythm {
  constructor(ctx) {
    super();
    this.music = Object.assign(ctx.createAnalyser(), { fftSize: 1024, smoothingTimeConstant: .6 });
    this.voice = Object.assign(ctx.createAnalyser(), { fftSize: 1024, smoothingTimeConstant: .3 });
    this.bins = new Uint8Array(512); this.wave = new Float32Array(1024);
    this.average = .3; this.last = 0;
  }
  listen(t, dt) {
    const m = this.m, b = this.bins;
    this.music.getByteFrequencyData(b);
    const band = (from, to) => { let s = 0; for (let i = from; i < to; i++) s += b[i]; return s / (to - from) / 255; };
    m.bass = band(1, 5); m.mid = band(8, 60); m.high = band(80, 260);
    this.average = mix(this.average, m.bass, min(1, dt * 1.5));
    if (t < this.last) this.last = 0;
    // At most three pulses a second, so nothing on screen can strobe.
    if (!this.step(t, dt) && m.bass > .25 && m.bass > this.average * 1.12 && t - this.last > .34) { m.pulse = 1; m.beats++; this.last = t; }
    this.voice.getFloatTimeDomainData(this.wave);
    let e = 0; for (const x of this.wave) e += x * x;
    const loud = min(1, Math.sqrt(e / this.wave.length) * 7);
    m.voice = mix(m.voice, loud, min(1, dt * (loud > m.voice ? 30 : 14)));
    return m;
  }
}

/* ---------- cats ---------- */
const CATS = [
  { fur: "#5d6670", light: "#8b959f", x: -2, s: .72, late: .10, wear: "shades" },
  { fur: "#f3ede0", light: "#ffffff", x: -1.03, s: .84, late: .05, wear: "bow" },
  { fur: "#f0913a", light: "#ffd9a8", x: 0, s: 1.12, late: 0, wear: "mic" },
  { fur: "#2b2a33", light: "#5b5968", x: 1.03, s: .84, late: .07, wear: "hat" },
  { fur: "#c98f62", light: "#f1cfae", x: 2, s: .72, late: .13, wear: "phones" },
];
function blob(g, x, y, rx, ry, color) { g.fillStyle = color; g.beginPath(); g.ellipse(x, y, max(0, rx), max(0, ry), 0, 0, TAU); g.fill(); }

function cat(g, c, x, y, r, mouth, t, sway) {
  g.save();
  g.translate(x, y);
  g.lineCap = g.lineJoin = "round";
  // tail and body
  g.strokeStyle = c.fur; g.lineWidth = r * .24;
  g.beginPath(); g.moveTo(r * .5, r * 1.9); g.quadraticCurveTo(r * 1.5, r * 1.8, r * (1.15 + .2 * sin(t * 2 + c.x)), r * (.8 + .15 * cos(t * 2.4 + c.x))); g.stroke();
  blob(g, 0, r * 1.75, r * .78, r * 1.05, c.fur);
  blob(g, 0, r * 1.8, r * .45, r * .75, c.light);
  g.rotate(sway);
  // ears
  for (const k of [-1, 1]) {
    for (const [z, col] of [[1, c.fur], [.55, "#f4a3a8"]]) {
      g.fillStyle = col; g.beginPath();
      g.moveTo(k * r * (.62 + .3 * z), -r * .35); g.lineTo(k * r * .78, -r * (.55 + .72 * z)); g.lineTo(k * r * (.52 - .3 * z), -r * .72); g.fill();
    }
  }
  blob(g, 0, 0, r, r * .88, c.fur);
  blob(g, 0, r * .36, r * .56, r * .4, c.light);
  // eyes: wide open when resting, squeezed shut on the big notes
  const shut = mouth > .55, blink = hash(floor(t * 1.7) + c.x * 9) > .93;
  for (const k of [-1, 1]) {
    const ex = k * r * .4, ey = -r * .14;
    if (shut || blink) {
      g.strokeStyle = c.wear === "hat" ? "#f5e9c9" : "#1b1a20"; g.lineWidth = r * .07; g.beginPath();
      g.arc(ex, ey + r * .06, r * .17, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
    } else {
      blob(g, ex, ey, r * .19, r * .22, "#f7f3da"); blob(g, ex, ey, r * .13, r * .2, "#7ecb6f");
      blob(g, ex + r * .02 * sin(t), ey, r * .06, r * .17, "#17161c"); blob(g, ex - r * .05, ey - r * .08, r * .04, r * .04, "#fff");
    }
  }
  // mouth follows the voice that was taken out of the song
  const open = r * (.03 + .34 * mouth);
  blob(g, 0, r * .4 + open * .6, r * (.16 + .1 * mouth), open, "#7d1f34");
  if (mouth > .15) blob(g, 0, r * .4 + open * 1.15, r * .12, open * .4, "#f08a94");
  g.fillStyle = "#ef8f98"; g.beginPath(); g.moveTo(-r * .1, r * .17); g.lineTo(r * .1, r * .17); g.lineTo(0, r * .29); g.fill();
  g.strokeStyle = "#ffffffaa"; g.lineWidth = r * .025;
  for (const k of [-1, 1]) for (const q of [-1, 0, 1]) { g.beginPath(); g.moveTo(k * r * .42, r * (.3 + q * .07)); g.lineTo(k * r * 1.12, r * (.24 + q * .17)); g.stroke(); }
  // outfits
  if (c.wear === "shades") {
    g.fillStyle = "#111"; for (const k of [-1, 1]) { g.beginPath(); g.roundRect(k * r * .42 - r * .29, -r * .36, r * .58, r * .4, r * .12); g.fill(); }
    g.fillRect(-r * .2, -r * .28, r * .4, r * .08); g.fillStyle = "#ffffff55"; for (const k of [-1, 1]) g.fillRect(k * r * .42 - r * .18, -r * .3, r * .1, r * .2);
  } else if (c.wear === "bow") {
    g.fillStyle = "#ff5f52"; g.beginPath(); g.moveTo(0, r * .95); g.lineTo(-r * .42, r * .74); g.lineTo(-r * .42, r * 1.18); g.lineTo(r * .42, r * .74); g.lineTo(r * .42, r * 1.18); g.fill(); blob(g, 0, r * .96, r * .11, r * .11, "#c93b32");
  } else if (c.wear === "hat") {
    g.fillStyle = "#14131a"; g.fillRect(-r * .42, -r * 1.62, r * .84, r * .8); g.beginPath(); g.ellipse(0, -r * .84, r * .72, r * .13, 0, 0, TAU); g.fill(); g.fillStyle = "#ffc531"; g.fillRect(-r * .42, -r * 1.05, r * .84, r * .14);
  } else if (c.wear === "phones") {
    g.strokeStyle = "#3fd0c9"; g.lineWidth = r * .13; g.beginPath(); g.arc(0, -r * .05, r * 1.02, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
    for (const k of [-1, 1]) blob(g, k * r * 1.0, r * .02, r * .17, r * .28, "#3fd0c9");
  }
  g.restore();
  if (c.wear === "mic") {
    g.save(); g.translate(x + r * .1, y + r * 1.12); g.rotate(-.35 + sway * .6);
    g.fillStyle = "#2a2a30"; g.beginPath(); g.roundRect(-r * .08, 0, r * .16, r * .85, r * .06); g.fill();
    blob(g, 0, -r * .04, r * .2, r * .2, "#b9c2c6"); blob(g, -r * .05, -r * .1, r * .07, r * .06, "#e9eef0"); blob(g, 0, r * .5, r * .22, r * .17, c.fur); g.restore();
  }
}

const history = [];
function cats(g, W, H, t, dt, m) {
  const beam = m.pulse * .12;
  g.fillStyle = "#4a0f22"; g.fillRect(0, 0, W, H);
  const folds = 22;      // curtain
  for (let i = 0; i < folds; i++) {
    const x = W * i / folds, w = W / folds, z = g.createLinearGradient(x, 0, x + w, 0);
    z.addColorStop(0, "#3a0a19"); z.addColorStop(.45 + .08 * sin(t * .7 + i), "#a3203f"); z.addColorStop(1, "#3a0a19");
    g.fillStyle = z; g.fillRect(x, 0, w + 1, H);
  }
  g.fillStyle = "#c9365a"; for (let i = 0; i < 9; i++) blob(g, W * (i + .5) / 9, 0, W / 16, H * .1, i % 2 ? "#c9365a" : "#b32a4c");
  g.fillStyle = "#2b1420"; g.fillRect(0, H * .6, W, H); g.fillStyle = "#54293a"; g.fillRect(0, H * .6, W, H * .012);
  g.globalCompositeOperation = "lighter";
  for (const k of [-1, 1]) {
    const lx = W * (.5 + k * .42), tx = W * (.5 + .16 * sin(t * .8 + k)), z = g.createLinearGradient(lx, 0, tx, H * .7);
    z.addColorStop(0, `rgba(255,226,150,${.34 + beam})`); z.addColorStop(1, "rgba(255,226,150,0)");
    g.fillStyle = z; g.beginPath(); g.moveTo(lx - 10, 0); g.lineTo(lx + 10, 0); g.lineTo(tx + W * .2, H * .8); g.lineTo(tx - W * .2, H * .8); g.fill();
  }
  g.globalCompositeOperation = "source-over";
  history.unshift(m.voice); history.length = min(history.length, 40);
  const r = min(W * .078, H * .125), gap = min(W * .19, r * 2.6);
  for (const i of [0, 4, 1, 3, 2]) {
    const c = CATS[i], voice = history[min(history.length - 1, floor(c.late / max(dt, .008)))] || 0;
    const hop = sin(min(1, m.pulse) * Math.PI) * r * .16, sway = .11 * cos(Math.PI * (m.beat ?? t * .7) + c.x * .35);
    blob(g, W / 2 + c.x * gap, H * .645, r * c.s * 1.1, r * .16, "#0006");
    cat(g, c, W / 2 + c.x * gap, H * .645 - r * c.s * 2.7 - hop, r * c.s, voice, t, sway);
  }
}

/* ---------- disco ---------- */
function disco(g, W, H, t, dt, m) {
  const z = g.createLinearGradient(0, 0, 0, H); z.addColorStop(0, "#0c0920"); z.addColorStop(.6, "#251150"); z.addColorStop(1, "#0c0920");
  g.fillStyle = z; g.fillRect(0, 0, W, H);
  const hz = H * .58, rows = 9, cols = 14;       // dance floor in perspective
  const at = (c, r) => { const d = (r / rows) ** 2.1; return [W / 2 + (c - cols / 2) * mix(W * .055, W * .2, d), hz + (H - hz) * d]; };
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const lit = hash(r * 31 + c * 17 + m.beats * 7) > .55, hue = floor(hash(c * 5 + r * 13 + floor(m.beats / 4)) * 6) * 60 + 20;
    g.fillStyle = `hsl(${hue} 90% ${lit ? 24 + 34 * m.pulse + 14 * m.bass : 13}%)`;
    const [a, b, d, e] = [at(c, r), at(c + 1, r), at(c + 1, r + 1), at(c, r + 1)];
    g.beginPath(); g.moveTo(a[0] + 1, a[1] + 1); g.lineTo(b[0] - 1, b[1] + 1); g.lineTo(d[0] - 1, d[1] - 1); g.lineTo(e[0] + 1, e[1] - 1); g.fill();
  }
  const R = min(W, H) * .15, bx = W / 2, by = H * .25;
  g.globalCompositeOperation = "lighter";
  for (let i = 0; i < 9; i++) {      // beams
    const a = t * .35 + i * TAU / 9, x = bx + cos(a) * W, y = by + sin(a) * W, w = W * .05;
    const q = g.createRadialGradient(bx, by, R, bx, by, W * .75); q.addColorStop(0, `hsla(${i * 40 + t * 20} 95% 65% / ${.2 + .25 * m.pulse})`); q.addColorStop(1, "transparent");
    g.fillStyle = q; g.beginPath(); g.moveTo(bx, by); g.lineTo(x - sin(a) * w, y + cos(a) * w); g.lineTo(x + sin(a) * w, y - cos(a) * w); g.fill();
  }
  for (let i = 0; i < 110; i++) {     // reflections wandering over the walls
    const lane = hash(i), x = ((hash(i + 50) + t * (.03 + .03 * lane)) % 1.1 - .05) * W, y = (lane * .95) * H, s = 4 + 9 * hash(i + 9);
    blob(g, x, y, s * 1.5, s, `hsla(${floor(hash(i + 3) * 6) * 60} 90% 75% / ${.2 + .45 * hash(i + floor(t * 2))})`);
  }
  g.globalCompositeOperation = "source-over";
  g.strokeStyle = "#8886"; g.lineWidth = 3; g.beginPath(); g.moveTo(bx, 0); g.lineTo(bx, by - R); g.stroke();
  blob(g, bx, by, R, R, "#39405e");
  const lat = 13;
  for (let j = 0; j < lat; j++) {
    const v0 = -Math.PI / 2 + Math.PI * j / lat, v1 = v0 + Math.PI / lat - .03, n = max(6, floor(26 * cos((v0 + v1) / 2)));
    for (let i = 0; i < n; i++) {
      const a0 = i * TAU / n + t * .6, a1 = a0 + TAU / n - .04; if (cos(a0) < 0 || cos(a1) < 0) continue;
      const shine = hash(i * 7 + j * 29 + floor(t * 3 + hash(i + j) * 5));
      g.fillStyle = shine > .86 ? "#fff" : `hsl(${hash(i * 3 + j) * 360} ${shine > .6 ? 80 : 22}% ${38 + 34 * cos(a0 - .6) * cos(v0 + .4) + 12 * m.pulse}%)`;
      g.beginPath(); g.moveTo(bx + R * sin(a0) * cos(v0), by + R * sin(v0)); g.lineTo(bx + R * sin(a1) * cos(v0), by + R * sin(v0)); g.lineTo(bx + R * sin(a1) * cos(v1), by + R * sin(v1)); g.lineTo(bx + R * sin(a0) * cos(v1), by + R * sin(v1)); g.fill();
    }
  }
}

/* ---------- comic ---------- */
const INKS = [["#ffd12e", "#ff9f1c", "#e8432e"], ["#38c6e8", "#1b8fd1", "#ffd12e"], ["#ff7eb0", "#f0498c", "#fff27a"], ["#7ddc5a", "#33b26b", "#ff5f52"], ["#ff8a5c", "#f25c3b", "#46d3e0"]];
const SHOUTS = ["LA LA!", "YEAH!", "WOW!", "BAM!", "OOH!", "HEY!", "BOOM!", "TRA-LA!", "MEOW!"];
let pops = [], popped = -1;
function comic(g, W, H, t, dt, m) {
  const ink = INKS[m.line % INKS.length], cx = W / 2, cy = H * .42, far = hypot(W, H);
  g.fillStyle = ink[0]; g.fillRect(0, 0, W, H);
  g.fillStyle = ink[1];
  for (let i = 0; i < 16; i++) { const a = i * TAU / 16 + t * .12; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + cos(a) * far, cy + sin(a) * far); g.lineTo(cx + cos(a + TAU / 32) * far, cy + sin(a + TAU / 32) * far); g.fill(); }
  g.fillStyle = "#ffffff66"; g.beginPath();
  const step = max(18, W / 60);
  for (let y = 0, j = 0; y < H + step; y += step * .86, j++) for (let x = (j % 2) * step / 2; x < W + step; x += step) {
    const d = hypot(x - cx, y - cy) / far, s = step * (.06 + d * (.55 + .35 * m.bass) + .08 * sin(d * 18 - t * 4)); if (s > 1) { g.moveTo(x + s, y); g.arc(x, y, s, 0, TAU); }
  }
  g.fill();
  if (m.pulse === 1 && m.beats !== popped && m.beats % 4 === 0) {
    popped = m.beats; const side = random() < .5 ? -1 : 1;
    pops.push({ x: cx + side * W * (.2 + .16 * random()), y: H * (.16 + .26 * random()), a: (random() - .5) * .5, word: SHOUTS[floor(random() * SHOUTS.length)], age: 0, n: 11 + floor(random() * 5) });
  }
  pops = pops.filter(p => (p.age += dt) < 1.7);
  for (const p of pops) {
    const k = p.age < .16 ? p.age / .16 * 1.2 : p.age < .26 ? mix(1.2, 1, (p.age - .16) / .1) : p.age > 1.5 ? (1.7 - p.age) / .2 : 1, s = min(W, H) * .16 * k;
    g.save(); g.translate(p.x, p.y); g.rotate(p.a);
    for (const [z, col] of [[1.12, "#17141c"], [1, "#fff"], [.84, ink[2]]]) { g.fillStyle = col; g.beginPath(); for (let i = 0; i < p.n * 2; i++) { const r = s * z * (i % 2 ? .72 : 1.18 + .2 * hash(i + p.n)), a = i * Math.PI / p.n; g.lineTo(cos(a) * r * 1.25, sin(a) * r); } g.fill(); }
    g.font = `800 ${s * .5}px Bricolage, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = s * .12; g.strokeStyle = "#17141c"; g.strokeText(p.word, 0, 0); g.fillStyle = "#fff"; g.fillText(p.word, 0, 0);
    g.restore();
  }
}

/* ---------- space ---------- */
const stars = Array.from({ length: 420 }, (_, i) => ({ x: hash(i) * 2 - 1, y: hash(i + 500) * 2 - 1, z: hash(i + 900) }));
function space(g, W, H, t, dt, m) {
  const z = g.createRadialGradient(W / 2, H * .4, 0, W / 2, H * .4, W * .7); z.addColorStop(0, "#1d2b63"); z.addColorStop(1, "#05060f"); g.fillStyle = z; g.fillRect(0, 0, W, H);
  g.lineCap = "round";
  const v = dt * (.08 + .5 * m.bass + .6 * m.pulse);
  for (const s of stars) {
    const was = s.z; s.z -= v; if (s.z < .03) { s.z = 1; continue; }
    const X = q => W / 2 + s.x / q * W * .35, Y = q => H * .4 + s.y / q * H * .35;
    g.strokeStyle = `rgba(255,255,255,${1 - s.z})`; g.lineWidth = (1 - s.z) * 4; g.beginPath(); g.moveTo(X(was + .004), Y(was + .004)); g.lineTo(X(s.z), Y(s.z)); g.stroke();
  }
  // an opera-singing planet
  const r = min(W, H) * .19 * (1 + .05 * m.pulse), x = W / 2 + sin(t * .5) * W * .05, y = H * .37 + sin(t * .9) * H * .02, o = m.voice;
  const ring = (a, b) => { g.save(); g.translate(x, y); g.rotate(-.32); for (const [k, c] of [[1.75, "#ffd98a"], [1.52, "#e58ac0"]]) { g.strokeStyle = c; g.lineWidth = r * .13; g.beginPath(); g.ellipse(0, 0, r * k, r * k * .28, 0, a, b); g.stroke(); } g.restore(); };
  ring(Math.PI, TAU);
  blob(g, x, y, r, r, "#5fd3c4"); g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip();
  for (let i = 0; i < 4; i++) blob(g, x, y + r * (-.72 + i * .52), r * 1.1, r * .1, "#46b3ad"); blob(g, x + r * .55, y + r * .5, r * 1.1, r * 1.1, "#0b2b4a33"); g.restore();
  ring(0, Math.PI);
  for (const k of [-1, 1]) {
    if (o > .5) { g.strokeStyle = "#12303a"; g.lineWidth = r * .06; g.beginPath(); g.arc(x + k * r * .36, y - r * .22, r * .15, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
    else { blob(g, x + k * r * .36, y - r * .28, r * .17, r * .2, "#fff"); blob(g, x + k * r * .36 + r * .04 * sin(t), y - r * .26, r * .08, r * .1, "#12303a"); }
    blob(g, x + k * r * .6, y + r * .02, r * .13, r * .08, "#ff8f9f88");
  }
  blob(g, x, y + r * (.3 + .1 * o), r * (.2 + .16 * o), r * (.04 + .34 * o), "#5a1836"); if (o > .2) blob(g, x, y + r * (.42 + .26 * o), r * .18, r * .1 * o, "#ff8f9f");
  // a cat astronaut drifts past now and then
  const u = (t % 26) / 13; if (u < 1) { const cx = mix(-.1, 1.1, u) * W, cy = H * (.2 + .1 * sin(u * 7)), s = min(W, H) * .045; g.save(); g.translate(cx, cy); g.rotate(t * .5); blob(g, 0, s * 1.6, s * .9, s * 1.1, "#e9edf2"); g.translate(0, 0); cat(g, { ...CATS[2], wear: "" }, 0, 0, s * .8, o, t, 0); blob(g, 0, 0, s * 1.35, s * 1.3, "#bfe6ff40"); g.restore(); }
}

export const SCENES = { cats, disco, comic, space };

/* ---------- party layer: crowd, confetti, flying emojis ---------- */
const PAPER = ["#ffc531", "#ff5f52", "#3fd0c9", "#ff7eb0", "#7ddc5a", "#ffffff"];
export class Party {
  bits = []; emojis = [];
  constructor(canvas) { this.canvas = canvas; this.g = canvas.getContext("2d"); }
  confetti(amount = 140) {
    const { width: W, height: H } = this.canvas;
    for (const k of [0, 1]) for (let i = 0; i < amount / 2; i++) { const a = mix(-1.35, -.75, random()), v = H * mix(.7, 1.6, random()); this.bits.push({ x: k * W, y: H * .8, vx: cos(a) * v * (k ? -1 : 1), vy: sin(a) * v, r: random() * TAU, w: mix(5, 12, random()) * W / 1300, c: PAPER[floor(random() * PAPER.length)], age: 0 }); }
    this.bits.splice(0, max(0, this.bits.length - 700));
  }
  emoji(e) { const { width: W, height: H } = this.canvas; this.emojis.push({ e, x: W * mix(.08, .92, random()), s: H * mix(.06, .11, random()), age: 0, k: random() * TAU }); this.emojis.splice(0, max(0, this.emojis.length - 60)); }
  frame(t, dt, m, crowd) {
    const g = this.g, { width: W, height: H } = this.canvas;
    g.clearRect(0, 0, W, H);
    if (crowd) this.crowd(g, W, H, t, m);
    this.bits = this.bits.filter(b => (b.age += dt) < 6 && b.y < H + 30);
    for (const b of this.bits) {
      b.vx *= 1 - 1.3 * dt; b.vy = min(b.vy + H * 1.1 * dt, H * .22); b.x += (b.vx + sin(b.age * 5 + b.r) * 40) * dt; b.y += b.vy * dt;
      g.save(); g.translate(b.x, b.y); g.rotate(b.r + b.age * 4); g.scale(1, cos(b.age * 9 + b.r)); g.fillStyle = b.c; g.fillRect(-b.w / 2, -b.w * .3, b.w, b.w * .6); g.restore();
    }
    this.emojis = this.emojis.filter(e => (e.age += dt) < 4);
    g.textAlign = "center"; g.textBaseline = "middle";
    for (const e of this.emojis) { const u = e.age / 4; g.globalAlpha = min(1, 4 * (1 - u)); g.font = `${e.s * min(1, e.age * 6)}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`; g.fillText(e.e, e.x + sin(e.age * 3 + e.k) * W * .02, H * (1.02 - u * .95)); }
    g.globalAlpha = 1;
  }
  crowd(g, W, H, t, m) {
    const tall = min(H, W * .75), n = Math.ceil(W / (tall * .085)), r = tall * .034, beat = m.beat ?? t * 1.2;
    for (const [row, col] of [[1, "#15202b"], [0, "#06090d"]]) for (let i = -1; i <= n; i++) {
      const s = i * 7 + row * 131, x = (i + .5 * row + .3 * hash(s)) * W / n, b = beat - .12 * hash(s + 5), bob = abs(sin(b * Math.PI)) * r * .55 * (.4 + hash(s + 1)), y = H - r * (1.1 + row * 1.5 + .8 * hash(s + 2)) - bob;
      const c = cos(b * Math.PI), wave = Math.sign(c) * abs(c) ** .7, up = hash(s + 3);      // arms are all the way over on the beat
      g.strokeStyle = g.fillStyle = col; g.lineWidth = r * .5; g.lineCap = "round";
      if (up > .45) for (const k of up > .75 ? [-1, 1] : [1]) {
        const hx = x + k * r * .9 + wave * r * .9, hy = y - r * (2.6 + hash(s + 4));
        g.beginPath(); g.moveTo(x + k * r * .9, y + r * 1.2); g.lineTo(hx, hy); g.stroke();
        if (up > .45 && up < .58) { const q = g.createRadialGradient(hx, hy - r * .4, 0, hx, hy - r * .4, r * 1.6); q.addColorStop(0, "#fff7d6"); q.addColorStop(.2, "#ffe9a088"); q.addColorStop(1, "#ffe9a000"); g.fillStyle = q; g.fillRect(hx - r * 2, hy - r * 2.4, r * 4, r * 4); g.fillStyle = col; }
      }
      blob(g, x, y, r * .8, r * .95, col); blob(g, x, y + r * 2, r * 1.35, r * 1.4, col);
      if (up < .12) { g.beginPath(); g.moveTo(x - r * .8, y - r * .3); g.lineTo(x - r * .65, y - r * 1.6); g.lineTo(x, y - r * .8); g.lineTo(x + r * .65, y - r * 1.6); g.lineTo(x + r * .8, y - r * .3); g.fill(); }
    }
  }
}
