/* Made by tools/old/build.cjs. Don't edit. */
(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __defProps = Object.defineProperties;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getOwnPropSymbols = Object.getOwnPropertySymbols;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __propIsEnum = Object.prototype.propertyIsEnumerable;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __spreadValues = (a, b) => {
    for (var prop in b || (b = {}))
      if (__hasOwnProp.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    if (__getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(b)) {
        if (__propIsEnum.call(b, prop))
          __defNormalProp(a, prop, b[prop]);
      }
    return a;
  };
  var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));
  var __esm = (fn, res, err) => function __init() {
    if (err) throw err[0];
    try {
      return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
    } catch (e) {
      throw err = [e], e;
    }
  };
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
  var __async = (__this, __arguments, generator) => {
    return new Promise((resolve, reject) => {
      var fulfilled = (value) => {
        try {
          step(generator.next(value));
        } catch (e) {
          reject(e);
        }
      };
      var rejected = (value) => {
        try {
          step(generator.throw(value));
        } catch (e) {
          reject(e);
        }
      };
      var step = (x) => x.done ? resolve(x.value) : Promise.resolve(x.value).then(fulfilled, rejected);
      step((generator = generator.apply(__this, __arguments)).next());
    });
  };

  // static/show.js
  function blob(g, x, y, rx, ry, color) {
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(x, y, max(0, rx), max(0, ry), 0, 0, TAU);
    g.fill();
  }
  function cat(g, c, x, y, r, mouth, t2, sway) {
    g.save();
    g.translate(x, y);
    g.lineCap = g.lineJoin = "round";
    g.strokeStyle = c.fur;
    g.lineWidth = r * 0.24;
    g.beginPath();
    g.moveTo(r * 0.5, r * 1.9);
    g.quadraticCurveTo(r * 1.5, r * 1.8, r * (1.15 + 0.2 * sin(t2 * 2 + c.x)), r * (0.8 + 0.15 * cos(t2 * 2.4 + c.x)));
    g.stroke();
    blob(g, 0, r * 1.75, r * 0.78, r * 1.05, c.fur);
    blob(g, 0, r * 1.8, r * 0.45, r * 0.75, c.light);
    g.rotate(sway);
    for (const k of [-1, 1]) {
      for (const [z, col] of [[1, c.fur], [0.55, "#f4a3a8"]]) {
        g.fillStyle = col;
        g.beginPath();
        g.moveTo(k * r * (0.62 + 0.3 * z), -r * 0.35);
        g.lineTo(k * r * 0.78, -r * (0.55 + 0.72 * z));
        g.lineTo(k * r * (0.52 - 0.3 * z), -r * 0.72);
        g.fill();
      }
    }
    blob(g, 0, 0, r, r * 0.88, c.fur);
    blob(g, 0, r * 0.36, r * 0.56, r * 0.4, c.light);
    const shut = mouth > 0.55, blink = hash(floor(t2 * 1.7) + c.x * 9) > 0.93;
    for (const k of [-1, 1]) {
      const ex = k * r * 0.4, ey = -r * 0.14;
      if (shut || blink) {
        g.strokeStyle = c.wear === "hat" ? "#f5e9c9" : "#1b1a20";
        g.lineWidth = r * 0.07;
        g.beginPath();
        g.arc(ex, ey + r * 0.06, r * 0.17, Math.PI * 1.1, Math.PI * 1.9);
        g.stroke();
      } else {
        blob(g, ex, ey, r * 0.19, r * 0.22, "#f7f3da");
        blob(g, ex, ey, r * 0.13, r * 0.2, "#7ecb6f");
        blob(g, ex + r * 0.02 * sin(t2), ey, r * 0.06, r * 0.17, "#17161c");
        blob(g, ex - r * 0.05, ey - r * 0.08, r * 0.04, r * 0.04, "#fff");
      }
    }
    const open = r * (0.03 + 0.34 * mouth);
    blob(g, 0, r * 0.4 + open * 0.6, r * (0.16 + 0.1 * mouth), open, "#7d1f34");
    if (mouth > 0.15) blob(g, 0, r * 0.4 + open * 1.15, r * 0.12, open * 0.4, "#f08a94");
    g.fillStyle = "#ef8f98";
    g.beginPath();
    g.moveTo(-r * 0.1, r * 0.17);
    g.lineTo(r * 0.1, r * 0.17);
    g.lineTo(0, r * 0.29);
    g.fill();
    g.strokeStyle = "#ffffffaa";
    g.lineWidth = r * 0.025;
    for (const k of [-1, 1]) for (const q of [-1, 0, 1]) {
      g.beginPath();
      g.moveTo(k * r * 0.42, r * (0.3 + q * 0.07));
      g.lineTo(k * r * 1.12, r * (0.24 + q * 0.17));
      g.stroke();
    }
    if (c.wear === "shades") {
      g.fillStyle = "#111";
      for (const k of [-1, 1]) {
        g.beginPath();
        g.roundRect(k * r * 0.42 - r * 0.29, -r * 0.36, r * 0.58, r * 0.4, r * 0.12);
        g.fill();
      }
      g.fillRect(-r * 0.2, -r * 0.28, r * 0.4, r * 0.08);
      g.fillStyle = "#ffffff55";
      for (const k of [-1, 1]) g.fillRect(k * r * 0.42 - r * 0.18, -r * 0.3, r * 0.1, r * 0.2);
    } else if (c.wear === "bow") {
      g.fillStyle = "#ff5f52";
      g.beginPath();
      g.moveTo(0, r * 0.95);
      g.lineTo(-r * 0.42, r * 0.74);
      g.lineTo(-r * 0.42, r * 1.18);
      g.lineTo(r * 0.42, r * 0.74);
      g.lineTo(r * 0.42, r * 1.18);
      g.fill();
      blob(g, 0, r * 0.96, r * 0.11, r * 0.11, "#c93b32");
    } else if (c.wear === "hat") {
      g.fillStyle = "#14131a";
      g.fillRect(-r * 0.42, -r * 1.62, r * 0.84, r * 0.8);
      g.beginPath();
      g.ellipse(0, -r * 0.84, r * 0.72, r * 0.13, 0, 0, TAU);
      g.fill();
      g.fillStyle = "#ffc531";
      g.fillRect(-r * 0.42, -r * 1.05, r * 0.84, r * 0.14);
    } else if (c.wear === "phones") {
      g.strokeStyle = "#3fd0c9";
      g.lineWidth = r * 0.13;
      g.beginPath();
      g.arc(0, -r * 0.05, r * 1.02, Math.PI * 1.08, Math.PI * 1.92);
      g.stroke();
      for (const k of [-1, 1]) blob(g, k * r * 1, r * 0.02, r * 0.17, r * 0.28, "#3fd0c9");
    }
    g.restore();
    if (c.wear === "mic") {
      g.save();
      g.translate(x + r * 0.1, y + r * 1.12);
      g.rotate(-0.35 + sway * 0.6);
      g.fillStyle = "#2a2a30";
      g.beginPath();
      g.roundRect(-r * 0.08, 0, r * 0.16, r * 0.85, r * 0.06);
      g.fill();
      blob(g, 0, -r * 0.04, r * 0.2, r * 0.2, "#b9c2c6");
      blob(g, -r * 0.05, -r * 0.1, r * 0.07, r * 0.06, "#e9eef0");
      blob(g, 0, r * 0.5, r * 0.22, r * 0.17, c.fur);
      g.restore();
    }
  }
  function cats(g, W, H, t2, dt, m) {
    var _a;
    const beam = m.pulse * 0.12;
    g.fillStyle = "#4a0f22";
    g.fillRect(0, 0, W, H);
    const folds = 22;
    for (let i = 0; i < folds; i++) {
      const x = W * i / folds, w = W / folds, z = g.createLinearGradient(x, 0, x + w, 0);
      z.addColorStop(0, "#3a0a19");
      z.addColorStop(0.45 + 0.08 * sin(t2 * 0.7 + i), "#a3203f");
      z.addColorStop(1, "#3a0a19");
      g.fillStyle = z;
      g.fillRect(x, 0, w + 1, H);
    }
    g.fillStyle = "#c9365a";
    for (let i = 0; i < 9; i++) blob(g, W * (i + 0.5) / 9, 0, W / 16, H * 0.1, i % 2 ? "#c9365a" : "#b32a4c");
    g.fillStyle = "#2b1420";
    g.fillRect(0, H * 0.6, W, H);
    g.fillStyle = "#54293a";
    g.fillRect(0, H * 0.6, W, H * 0.012);
    g.globalCompositeOperation = "lighter";
    for (const k of [-1, 1]) {
      const lx = W * (0.5 + k * 0.42), tx = W * (0.5 + 0.16 * sin(t2 * 0.8 + k)), z = g.createLinearGradient(lx, 0, tx, H * 0.7);
      z.addColorStop(0, "rgba(255,226,150,".concat(0.34 + beam, ")"));
      z.addColorStop(1, "rgba(255,226,150,0)");
      g.fillStyle = z;
      g.beginPath();
      g.moveTo(lx - 10, 0);
      g.lineTo(lx + 10, 0);
      g.lineTo(tx + W * 0.2, H * 0.8);
      g.lineTo(tx - W * 0.2, H * 0.8);
      g.fill();
    }
    g.globalCompositeOperation = "source-over";
    history.unshift(m.voice);
    history.length = min(history.length, 40);
    const r = min(W * 0.078, H * 0.125), gap = min(W * 0.19, r * 2.6);
    for (const i of [0, 4, 1, 3, 2]) {
      const c = CATS[i], voice = history[min(history.length - 1, floor(c.late / max(dt, 8e-3)))] || 0;
      const hop = sin(min(1, m.pulse) * Math.PI) * r * 0.16, sway = 0.11 * cos(Math.PI * ((_a = m.beat) != null ? _a : t2 * 0.7) + c.x * 0.35);
      blob(g, W / 2 + c.x * gap, H * 0.645, r * c.s * 1.1, r * 0.16, "#0006");
      cat(g, c, W / 2 + c.x * gap, H * 0.645 - r * c.s * 2.7 - hop, r * c.s, voice, t2, sway);
    }
  }
  function disco(g, W, H, t2, dt, m) {
    const z = g.createLinearGradient(0, 0, 0, H);
    z.addColorStop(0, "#0c0920");
    z.addColorStop(0.6, "#251150");
    z.addColorStop(1, "#0c0920");
    g.fillStyle = z;
    g.fillRect(0, 0, W, H);
    const hz = H * 0.58, rows = 9, cols = 14;
    const at = (c, r) => {
      const d = (r / rows) ** 2.1;
      return [W / 2 + (c - cols / 2) * mix(W * 0.055, W * 0.2, d), hz + (H - hz) * d];
    };
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const lit = hash(r * 31 + c * 17 + m.beats * 7) > 0.55, hue = floor(hash(c * 5 + r * 13 + floor(m.beats / 4)) * 6) * 60 + 20;
      g.fillStyle = "hsl(".concat(hue, " 90% ").concat(lit ? 24 + 34 * m.pulse + 14 * m.bass : 13, "%)");
      const [a, b, d, e] = [at(c, r), at(c + 1, r), at(c + 1, r + 1), at(c, r + 1)];
      g.beginPath();
      g.moveTo(a[0] + 1, a[1] + 1);
      g.lineTo(b[0] - 1, b[1] + 1);
      g.lineTo(d[0] - 1, d[1] - 1);
      g.lineTo(e[0] + 1, e[1] - 1);
      g.fill();
    }
    const R = min(W, H) * 0.15, bx = W / 2, by = H * 0.25;
    g.globalCompositeOperation = "lighter";
    for (let i = 0; i < 9; i++) {
      const a = t2 * 0.35 + i * TAU / 9, x = bx + cos(a) * W, y = by + sin(a) * W, w = W * 0.05;
      const q = g.createRadialGradient(bx, by, R, bx, by, W * 0.75);
      q.addColorStop(0, "hsla(".concat(i * 40 + t2 * 20, " 95% 65% / ").concat(0.2 + 0.25 * m.pulse, ")"));
      q.addColorStop(1, "transparent");
      g.fillStyle = q;
      g.beginPath();
      g.moveTo(bx, by);
      g.lineTo(x - sin(a) * w, y + cos(a) * w);
      g.lineTo(x + sin(a) * w, y - cos(a) * w);
      g.fill();
    }
    for (let i = 0; i < 110; i++) {
      const lane = hash(i), x = ((hash(i + 50) + t2 * (0.03 + 0.03 * lane)) % 1.1 - 0.05) * W, y = lane * 0.95 * H, s = 4 + 9 * hash(i + 9);
      blob(g, x, y, s * 1.5, s, "hsla(".concat(floor(hash(i + 3) * 6) * 60, " 90% 75% / ").concat(0.2 + 0.45 * hash(i + floor(t2 * 2)), ")"));
    }
    g.globalCompositeOperation = "source-over";
    g.strokeStyle = "#8886";
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(bx, 0);
    g.lineTo(bx, by - R);
    g.stroke();
    blob(g, bx, by, R, R, "#39405e");
    const lat = 13;
    for (let j = 0; j < lat; j++) {
      const v0 = -Math.PI / 2 + Math.PI * j / lat, v1 = v0 + Math.PI / lat - 0.03, n = max(6, floor(26 * cos((v0 + v1) / 2)));
      for (let i = 0; i < n; i++) {
        const a0 = i * TAU / n + t2 * 0.6, a1 = a0 + TAU / n - 0.04;
        if (cos(a0) < 0 || cos(a1) < 0) continue;
        const shine = hash(i * 7 + j * 29 + floor(t2 * 3 + hash(i + j) * 5));
        g.fillStyle = shine > 0.86 ? "#fff" : "hsl(".concat(hash(i * 3 + j) * 360, " ").concat(shine > 0.6 ? 80 : 22, "% ").concat(38 + 34 * cos(a0 - 0.6) * cos(v0 + 0.4) + 12 * m.pulse, "%)");
        g.beginPath();
        g.moveTo(bx + R * sin(a0) * cos(v0), by + R * sin(v0));
        g.lineTo(bx + R * sin(a1) * cos(v0), by + R * sin(v0));
        g.lineTo(bx + R * sin(a1) * cos(v1), by + R * sin(v1));
        g.lineTo(bx + R * sin(a0) * cos(v1), by + R * sin(v1));
        g.fill();
      }
    }
  }
  function comic(g, W, H, t2, dt, m) {
    const ink = INKS[m.line % INKS.length], cx = W / 2, cy = H * 0.42, far = hypot(W, H);
    g.fillStyle = ink[0];
    g.fillRect(0, 0, W, H);
    g.fillStyle = ink[1];
    for (let i = 0; i < 16; i++) {
      const a = i * TAU / 16 + t2 * 0.12;
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + cos(a) * far, cy + sin(a) * far);
      g.lineTo(cx + cos(a + TAU / 32) * far, cy + sin(a + TAU / 32) * far);
      g.fill();
    }
    g.fillStyle = "#ffffff66";
    g.beginPath();
    const step = max(18, W / 60);
    for (let y = 0, j = 0; y < H + step; y += step * 0.86, j++) for (let x = j % 2 * step / 2; x < W + step; x += step) {
      const d = hypot(x - cx, y - cy) / far, s = step * (0.06 + d * (0.55 + 0.35 * m.bass) + 0.08 * sin(d * 18 - t2 * 4));
      if (s > 1) {
        g.moveTo(x + s, y);
        g.arc(x, y, s, 0, TAU);
      }
    }
    g.fill();
    if (m.pulse === 1 && m.beats !== popped && m.beats % 4 === 0) {
      popped = m.beats;
      const side = random() < 0.5 ? -1 : 1;
      pops.push({ x: cx + side * W * (0.2 + 0.16 * random()), y: H * (0.16 + 0.26 * random()), a: (random() - 0.5) * 0.5, word: SHOUTS[floor(random() * SHOUTS.length)], age: 0, n: 11 + floor(random() * 5) });
    }
    pops = pops.filter((p) => (p.age += dt) < 1.7);
    for (const p of pops) {
      const k = p.age < 0.16 ? p.age / 0.16 * 1.2 : p.age < 0.26 ? mix(1.2, 1, (p.age - 0.16) / 0.1) : p.age > 1.5 ? (1.7 - p.age) / 0.2 : 1, s = min(W, H) * 0.16 * k;
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.a);
      for (const [z, col] of [[1.12, "#17141c"], [1, "#fff"], [0.84, ink[2]]]) {
        g.fillStyle = col;
        g.beginPath();
        for (let i = 0; i < p.n * 2; i++) {
          const r = s * z * (i % 2 ? 0.72 : 1.18 + 0.2 * hash(i + p.n)), a = i * Math.PI / p.n;
          g.lineTo(cos(a) * r * 1.25, sin(a) * r);
        }
        g.fill();
      }
      g.font = "800 ".concat(s * 0.5, "px Bricolage, sans-serif");
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.lineJoin = "round";
      g.lineWidth = s * 0.12;
      g.strokeStyle = "#17141c";
      g.strokeText(p.word, 0, 0);
      g.fillStyle = "#fff";
      g.fillText(p.word, 0, 0);
      g.restore();
    }
  }
  function space(g, W, H, t2, dt, m) {
    const z = g.createRadialGradient(W / 2, H * 0.4, 0, W / 2, H * 0.4, W * 0.7);
    z.addColorStop(0, "#1d2b63");
    z.addColorStop(1, "#05060f");
    g.fillStyle = z;
    g.fillRect(0, 0, W, H);
    g.lineCap = "round";
    const v = dt * (0.08 + 0.5 * m.bass + 0.6 * m.pulse);
    for (const s of stars) {
      const was = s.z;
      s.z -= v;
      if (s.z < 0.03) {
        s.z = 1;
        continue;
      }
      const X = (q) => W / 2 + s.x / q * W * 0.35, Y = (q) => H * 0.4 + s.y / q * H * 0.35;
      g.strokeStyle = "rgba(255,255,255,".concat(1 - s.z, ")");
      g.lineWidth = (1 - s.z) * 4;
      g.beginPath();
      g.moveTo(X(was + 4e-3), Y(was + 4e-3));
      g.lineTo(X(s.z), Y(s.z));
      g.stroke();
    }
    const r = min(W, H) * 0.19 * (1 + 0.05 * m.pulse), x = W / 2 + sin(t2 * 0.5) * W * 0.05, y = H * 0.37 + sin(t2 * 0.9) * H * 0.02, o = m.voice;
    const ring = (a, b) => {
      g.save();
      g.translate(x, y);
      g.rotate(-0.32);
      for (const [k, c] of [[1.75, "#ffd98a"], [1.52, "#e58ac0"]]) {
        g.strokeStyle = c;
        g.lineWidth = r * 0.13;
        g.beginPath();
        g.ellipse(0, 0, r * k, r * k * 0.28, 0, a, b);
        g.stroke();
      }
      g.restore();
    };
    ring(Math.PI, TAU);
    blob(g, x, y, r, r, "#5fd3c4");
    g.save();
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.clip();
    for (let i = 0; i < 4; i++) blob(g, x, y + r * (-0.72 + i * 0.52), r * 1.1, r * 0.1, "#46b3ad");
    blob(g, x + r * 0.55, y + r * 0.5, r * 1.1, r * 1.1, "#0b2b4a33");
    g.restore();
    ring(0, Math.PI);
    for (const k of [-1, 1]) {
      if (o > 0.5) {
        g.strokeStyle = "#12303a";
        g.lineWidth = r * 0.06;
        g.beginPath();
        g.arc(x + k * r * 0.36, y - r * 0.22, r * 0.15, Math.PI * 1.1, Math.PI * 1.9);
        g.stroke();
      } else {
        blob(g, x + k * r * 0.36, y - r * 0.28, r * 0.17, r * 0.2, "#fff");
        blob(g, x + k * r * 0.36 + r * 0.04 * sin(t2), y - r * 0.26, r * 0.08, r * 0.1, "#12303a");
      }
      blob(g, x + k * r * 0.6, y + r * 0.02, r * 0.13, r * 0.08, "#ff8f9f88");
    }
    blob(g, x, y + r * (0.3 + 0.1 * o), r * (0.2 + 0.16 * o), r * (0.04 + 0.34 * o), "#5a1836");
    if (o > 0.2) blob(g, x, y + r * (0.42 + 0.26 * o), r * 0.18, r * 0.1 * o, "#ff8f9f");
    const u = t2 % 26 / 13;
    if (u < 1) {
      const cx = mix(-0.1, 1.1, u) * W, cy = H * (0.2 + 0.1 * sin(u * 7)), s = min(W, H) * 0.045;
      g.save();
      g.translate(cx, cy);
      g.rotate(t2 * 0.5);
      blob(g, 0, s * 1.6, s * 0.9, s * 1.1, "#e9edf2");
      g.translate(0, 0);
      cat(g, __spreadProps(__spreadValues({}, CATS[2]), { wear: "" }), 0, 0, s * 0.8, o, t2, 0);
      blob(g, 0, 0, s * 1.35, s * 1.3, "#bfe6ff40");
      g.restore();
    }
  }
  var TAU, sin, cos, max, min, abs, floor, random, hypot, mix, hash, Rhythm, Ears, CATS, history, INKS, SHOUTS, pops, popped, stars, SCENES, PAPER, Party;
  var init_show = __esm({
    "static/show.js"() {
      TAU = Math.PI * 2;
      ({ sin, cos, max, min, abs, floor, random, hypot } = Math);
      mix = (a, b, u) => a + (b - a) * u;
      hash = (n) => {
        const x = sin(n * 127.1 + 11.7) * 43758.5453;
        return x - floor(x);
      };
      Rhythm = class {
        constructor() {
          __publicField(this, "m", { bass: 0, mid: 0, high: 0, voice: 0, pulse: 0, beats: 0, beat: 0, line: 0 });
          __publicField(this, "times", []);
        }
        /** Which beat it is at `t`, with fractions: 7.5 is halfway from beat 7 to beat 8. */
        at(t2) {
          const b = this.times, n = b.length;
          let lo = 0, hi = n - 1;
          while (hi - lo > 1) {
            const k = lo + hi >> 1;
            b[k] <= t2 ? lo = k : hi = k;
          }
          const beat = lo + (t2 - b[lo]) / (b[hi] - b[lo]);
          return (b[n - 1] - b[0]) / (n - 1) < 0.37 ? beat / 2 : beat;
        }
        step(t2, dt) {
          const m = this.m, was = m.beats;
          m.pulse = max(0, m.pulse - dt * 3.2);
          if (this.times.length < 8) return m.beat += dt * 1.9, false;
          m.beat = this.at(t2);
          m.beats = floor(m.beat);
          if (m.beats === was + 1) m.pulse = 1;
          return true;
        }
        /** For a phone that shows the song without hearing it: the music is imagined from beats and lyrics. */
        imagine(t2, dt, singing) {
          const m = this.m;
          this.step(t2, dt);
          m.bass = 0.3 + 0.4 * m.pulse;
          m.mid = 0.4;
          m.high = 0.3;
          m.voice = mix(m.voice, singing ? 0.45 + 0.35 * abs(sin(t2 * 8)) : 0, min(1, dt * 18));
          return m;
        }
      };
      Ears = class extends Rhythm {
        constructor(ctx) {
          super();
          this.music = Object.assign(ctx.createAnalyser(), { fftSize: 1024, smoothingTimeConstant: 0.6 });
          this.voice = Object.assign(ctx.createAnalyser(), { fftSize: 1024, smoothingTimeConstant: 0.3 });
          this.bins = new Uint8Array(512);
          this.wave = new Float32Array(1024);
          this.average = 0.3;
          this.last = 0;
        }
        listen(t2, dt) {
          const m = this.m, b = this.bins;
          this.music.getByteFrequencyData(b);
          const band = (from, to) => {
            let s = 0;
            for (let i = from; i < to; i++) s += b[i];
            return s / (to - from) / 255;
          };
          m.bass = band(1, 5);
          m.mid = band(8, 60);
          m.high = band(80, 260);
          this.average = mix(this.average, m.bass, min(1, dt * 1.5));
          if (t2 < this.last) this.last = 0;
          if (!this.step(t2, dt) && m.bass > 0.25 && m.bass > this.average * 1.12 && t2 - this.last > 0.34) {
            m.pulse = 1;
            m.beats++;
            this.last = t2;
          }
          this.voice.getFloatTimeDomainData(this.wave);
          let e = 0;
          for (const x of this.wave) e += x * x;
          const loud = min(1, Math.sqrt(e / this.wave.length) * 7);
          m.voice = mix(m.voice, loud, min(1, dt * (loud > m.voice ? 30 : 14)));
          return m;
        }
      };
      CATS = [
        { fur: "#5d6670", light: "#8b959f", x: -2, s: 0.72, late: 0.1, wear: "shades" },
        { fur: "#f3ede0", light: "#ffffff", x: -1.03, s: 0.84, late: 0.05, wear: "bow" },
        { fur: "#f0913a", light: "#ffd9a8", x: 0, s: 1.12, late: 0, wear: "mic" },
        { fur: "#2b2a33", light: "#5b5968", x: 1.03, s: 0.84, late: 0.07, wear: "hat" },
        { fur: "#c98f62", light: "#f1cfae", x: 2, s: 0.72, late: 0.13, wear: "phones" }
      ];
      history = [];
      INKS = [["#ffd12e", "#ff9f1c", "#e8432e"], ["#38c6e8", "#1b8fd1", "#ffd12e"], ["#ff7eb0", "#f0498c", "#fff27a"], ["#7ddc5a", "#33b26b", "#ff5f52"], ["#ff8a5c", "#f25c3b", "#46d3e0"]];
      SHOUTS = ["LA LA!", "YEAH!", "WOW!", "BAM!", "OOH!", "HEY!", "BOOM!", "TRA-LA!", "MEOW!"];
      pops = [];
      popped = -1;
      stars = Array.from({ length: 420 }, (_, i) => ({ x: hash(i) * 2 - 1, y: hash(i + 500) * 2 - 1, z: hash(i + 900) }));
      SCENES = { cats, disco, comic, space };
      PAPER = ["#ffc531", "#ff5f52", "#3fd0c9", "#ff7eb0", "#7ddc5a", "#ffffff"];
      Party = class {
        constructor(canvas) {
          __publicField(this, "bits", []);
          __publicField(this, "emojis", []);
          this.canvas = canvas;
          this.g = canvas.getContext("2d");
        }
        confetti(amount = 140) {
          const { width: W, height: H } = this.canvas;
          for (const k of [0, 1]) for (let i = 0; i < amount / 2; i++) {
            const a = mix(-1.35, -0.75, random()), v = H * mix(0.7, 1.6, random());
            this.bits.push({ x: k * W, y: H * 0.8, vx: cos(a) * v * (k ? -1 : 1), vy: sin(a) * v, r: random() * TAU, w: mix(5, 12, random()) * W / 1300, c: PAPER[floor(random() * PAPER.length)], age: 0 });
          }
          this.bits.splice(0, max(0, this.bits.length - 700));
        }
        emoji(e) {
          const { width: W, height: H } = this.canvas;
          this.emojis.push({ e, x: W * mix(0.08, 0.92, random()), s: H * mix(0.06, 0.11, random()), age: 0, k: random() * TAU });
          this.emojis.splice(0, max(0, this.emojis.length - 60));
        }
        frame(t2, dt, m, crowd) {
          const g = this.g, { width: W, height: H } = this.canvas;
          g.clearRect(0, 0, W, H);
          if (crowd) this.crowd(g, W, H, t2, m);
          this.bits = this.bits.filter((b) => (b.age += dt) < 6 && b.y < H + 30);
          for (const b of this.bits) {
            b.vx *= 1 - 1.3 * dt;
            b.vy = min(b.vy + H * 1.1 * dt, H * 0.22);
            b.x += (b.vx + sin(b.age * 5 + b.r) * 40) * dt;
            b.y += b.vy * dt;
            g.save();
            g.translate(b.x, b.y);
            g.rotate(b.r + b.age * 4);
            g.scale(1, cos(b.age * 9 + b.r));
            g.fillStyle = b.c;
            g.fillRect(-b.w / 2, -b.w * 0.3, b.w, b.w * 0.6);
            g.restore();
          }
          this.emojis = this.emojis.filter((e) => (e.age += dt) < 4);
          g.textAlign = "center";
          g.textBaseline = "middle";
          for (const e of this.emojis) {
            const u = e.age / 4;
            g.globalAlpha = min(1, 4 * (1 - u));
            g.font = "".concat(e.s * min(1, e.age * 6), 'px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif');
            g.fillText(e.e, e.x + sin(e.age * 3 + e.k) * W * 0.02, H * (1.02 - u * 0.95));
          }
          g.globalAlpha = 1;
        }
        crowd(g, W, H, t2, m) {
          var _a;
          const tall = min(H, W * 0.75), n = Math.ceil(W / (tall * 0.085)), r = tall * 0.034, beat = (_a = m.beat) != null ? _a : t2 * 1.2;
          for (const [row, col] of [[1, "#15202b"], [0, "#06090d"]]) for (let i = -1; i <= n; i++) {
            const s = i * 7 + row * 131, x = (i + 0.5 * row + 0.3 * hash(s)) * W / n, b = beat - 0.12 * hash(s + 5), bob = abs(sin(b * Math.PI)) * r * 0.55 * (0.4 + hash(s + 1)), y = H - r * (1.1 + row * 1.5 + 0.8 * hash(s + 2)) - bob;
            const c = cos(b * Math.PI), wave = Math.sign(c) * abs(c) ** 0.7, up = hash(s + 3);
            g.strokeStyle = g.fillStyle = col;
            g.lineWidth = r * 0.5;
            g.lineCap = "round";
            if (up > 0.45) for (const k of up > 0.75 ? [-1, 1] : [1]) {
              const hx = x + k * r * 0.9 + wave * r * 0.9, hy = y - r * (2.6 + hash(s + 4));
              g.beginPath();
              g.moveTo(x + k * r * 0.9, y + r * 1.2);
              g.lineTo(hx, hy);
              g.stroke();
              if (up > 0.45 && up < 0.58) {
                const q = g.createRadialGradient(hx, hy - r * 0.4, 0, hx, hy - r * 0.4, r * 1.6);
                q.addColorStop(0, "#fff7d6");
                q.addColorStop(0.2, "#ffe9a088");
                q.addColorStop(1, "#ffe9a000");
                g.fillStyle = q;
                g.fillRect(hx - r * 2, hy - r * 2.4, r * 4, r * 4);
                g.fillStyle = col;
              }
            }
            blob(g, x, y, r * 0.8, r * 0.95, col);
            blob(g, x, y + r * 2, r * 1.35, r * 1.4, col);
            if (up < 0.12) {
              g.beginPath();
              g.moveTo(x - r * 0.8, y - r * 0.3);
              g.lineTo(x - r * 0.65, y - r * 1.6);
              g.lineTo(x, y - r * 0.8);
              g.lineTo(x + r * 0.65, y - r * 1.6);
              g.lineTo(x + r * 0.8, y - r * 0.3);
              g.fill();
            }
          }
        }
      };
    }
  });

  // static/sync.js
  var clamp, median, SoundClock, SharedClock, light, Picture;
  var init_sync = __esm({
    "static/sync.js"() {
      clamp = (x, a, b) => Math.min(b, Math.max(a, x));
      median = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
      SoundClock = class {
        constructor(ctx) {
          this.ctx = ctx;
          this.offsets = [];
          this.extra = 0;
        }
        sample() {
          var _a;
          const c = this.ctx, wall = performance.now() / 1e3, plain = c.currentTime - (c.outputLatency || c.baseLatency || 0) - wall;
          const o = (_a = c.getOutputTimestamp) == null ? void 0 : _a.call(c);
          let off = (o == null ? void 0 : o.performanceTime) ? o.contextTime - o.performanceTime / 1e3 : plain;
          if (Math.abs(off - plain) > 0.5) off = plain;
          if (this.offsets.length && Math.abs(off - median(this.offsets)) > 0.06) {
            if (++this.odd > 6) this.offsets = [];
            else return;
          }
          this.odd = 0;
          this.offsets.push(off);
          if (this.offsets.length > 40) this.offsets.shift();
          this.offset = this.offsets.reduce((a, b) => a + b, 0) / this.offsets.length;
        }
        reset() {
          this.offsets = [];
          this.offset = null;
        }
        /** `extra` is a delay the browser can't know about, such as a TV or a Bluetooth speaker. */
        heard(ms = performance.now()) {
          if (this.offset == null) this.sample();
          return ms / 1e3 + this.offset - this.extra;
        }
      };
      SharedClock = class {
        constructor() {
          __publicField(this, "answers", []);
          __publicField(this, "offset", 0);
        }
        ask(times = 6) {
          return __async(this, null, function* () {
            for (let i = 0; i < times; i++) {
              try {
                const a = performance.now(), server = yield (yield fetch("/api/clock", { cache: "no-store" })).json(), b = performance.now();
                this.answers.push({ trip: b - a, offset: server - (a + b) / 2e3 });
              } catch (e) {
                break;
              }
            }
            this.answers.splice(0, this.answers.length - 24);
            if (this.answers.length) this.offset = this.answers.reduce((x, y) => y.trip < x.trip ? y : x).offset;
          });
        }
        at(ms = performance.now()) {
          return ms / 1e3 + this.offset;
        }
      };
      light = (song) => song.small && (matchMedia("(pointer:coarse)").matches || localStorage.getItem("karaoke.light")) ? song.small : song.video;
      Picture = class {
        constructor(video, soundAt, tooSlow) {
          Object.assign(this, { video, soundAt, tooSlow, late: 0, errors: [], settle: 0, off: 0, lead: +localStorage.getItem("karaoke.lead") || (matchMedia("(pointer:coarse)").matches ? 0.8 : 0.3), hold: 0, jumps: [], seen: 0, chasing: 0 });
          if (video.requestVideoFrameCallback) {
            const frame = (now, m) => {
              this.see(m.mediaTime - this.want(m.expectedDisplayTime));
              video.requestVideoFrameCallback(frame);
            };
            video.requestVideoFrameCallback(frame);
          } else this.blind = true;
        }
        // Where the video should be. `late` is how much later the song's sound file is than its picture.
        want(ms) {
          return this.soundAt(ms) - this.late;
        }
        fresh() {
          this.errors = [];
          this.hold = this.chasing = 0;
          this.jumped = false;
          this.seen = performance.now();
        }
        /** Puts the video at a moment and waits until it can roll. Never holds the song up for long. */
        cue(t2) {
          return __async(this, null, function* () {
            const v = this.video;
            this.fresh();
            this.jumps = [];
            v.playbackRate = 1;
            v.pause();
            const ready = new Promise((r) => {
              v.onseeked = v.oncanplay = () => {
                if (v.readyState > 2 && !v.seeking) r();
              };
              setTimeout(r, 1200);
            });
            v.currentTime = Math.max(0, t2 - this.late);
            yield ready;
            v.onseeked = v.oncanplay = null;
          });
        }
        roll() {
          this.fresh();
          this.settle = 0;
          this.video.play().catch(() => {
          });
        }
        /** Joins a song that is already playing. */
        join() {
          this.jumps = [];
          this.jump();
          this.video.play().catch(() => {
          });
        }
        jump() {
          var _a;
          const now = performance.now();
          this.fresh();
          this.jumped = true;
          this.settle = now + 80;
          this.video.playbackRate = 1;
          this.jumps = [...this.jumps.filter((t2) => now - t2 < 3e4), now];
          if (this.jumps.length > 3) (_a = this.tooSlow) == null ? void 0 : _a.call(this);
          this.video.currentTime = Math.max(0, this.want(now) + this.lead);
        }
        see(error) {
          const v = this.video, now = performance.now();
          this.seen = now;
          if (v.paused || v.seeking || this.hold || now < this.settle) return;
          this.errors.push(error);
          if (this.errors.length > 3) this.errors.shift();
          if (this.errors.length < 3) return;
          const off = this.off = median(this.errors);
          if (this.jumped) {
            this.jumped = false;
            this.lead = clamp(this.lead - off + 0.15, 0.15, 8);
            try {
              localStorage.setItem("karaoke.lead", this.lead.toFixed(2));
            } catch (e) {
            }
          }
          if (off > 0.3) {
            this.hold = now + off * 1e3;
            v.pause();
            return;
          }
          if (off < -0.3 && this.may(now)) return this.jump();
          const rate = Math.abs(off) < (v.playbackRate === 1 ? 0.015 : 6e-3) ? 1 : clamp(1 - off * 2.5, 0.5, 1.75);
          if (Math.abs(rate - v.playbackRate) > 4e-3) v.playbackRate = rate;
          if (off > -0.08) this.chasing = 0;
          else if (!this.chasing) this.chasing = now;
          else if (now - this.chasing > 2500 && this.may(now)) this.jump();
        }
        /** Every further jump in half a minute has to wait longer, so that a hopeless device shows a film and not a slide show. */
        may(now) {
          const n = this.jumps.length;
          return !n || now - this.jumps[n - 1] > (n < 3 ? 400 : 2e3 * n);
        }
        /** To be called with every drawing while the song plays. */
        follow() {
          const v = this.video, now = performance.now();
          if (this.hold) {
            if (now >= this.hold - 20 && !v.seeking) {
              this.fresh();
              this.settle = now + 80;
              v.play().catch(() => {
              });
            }
            return;
          }
          if (v.paused) {
            if (!v.seeking) this.join();
            return;
          }
          if (this.blind && v.readyState > 2) this.see(v.currentTime - this.want(now));
        }
      };
    }
  });

  // static/i18n.js
  function chooseLanguage(select) {
    select.replaceChildren(...LANGUAGES.map((l) => {
      const own = new Intl.DisplayNames(l, { type: "language" }).of(l);
      return new Option(own[0].toLocaleUpperCase(l) + own.slice(1), l, false, l === lang);
    }));
    select.onchange = () => {
      localStorage.setItem("karaoke.lang", select.value);
      location.reload();
    };
  }
  function message(text) {
    if (words[text]) return words[text];
    for (const [key, re] of patterns) {
      const m = re.exec(text);
      if (m) return t(key, ...m.slice(1));
    }
    return text;
  }
  function translatePage() {
    document.documentElement.lang = lang;
    document.documentElement.dir = LEFTWARDS.includes(lang) ? "rtl" : "ltr";
    if (lang === "en") return;
    document.title = t(document.title);
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const n = walk.currentNode, key = n.data.trim();
      if (words[key]) n.data = n.data.replace(key, () => words[key]);
    }
    for (const e of document.querySelectorAll("[aria-label],[placeholder]"))
      for (const a of ["aria-label", "placeholder"]) if (e.hasAttribute(a)) e.setAttribute(a, t(e.getAttribute(a)));
  }
  var LANGUAGES, LEFTWARDS, lang, words, t, patterns;
  var init_i18n = __esm({
    "static/i18n.js"() {
      LANGUAGES = ["en", "zh", "hi", "es", "ar", "fr", "de"];
      LEFTWARDS = ["ar"];
      lang = [localStorage.getItem("karaoke.lang"), ...navigator.languages.map((l) => l.slice(0, 2).toLowerCase())].find((l) => LANGUAGES.includes(l)) || "en";
      words = lang === "en" ? {} : (() => {
        try {
          const r = new XMLHttpRequest();
          r.open("GET", lang + ".json", false);
          r.send();
          return JSON.parse(r.responseText);
        } catch (e) {
          return {};
        }
      })();
      t = (text, ...values) => {
        var _a;
        return ((_a = words[text]) != null ? _a : text).replace(/\{(\d)\}/g, (_, i) => values[i]);
      };
      patterns = Object.keys(words).filter((k) => k.includes("{0}")).map((k) => [k, new RegExp("^" + k.split(/\{\d\}/).map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("(.*)") + "$", "s")]);
    }
  });

  // static/jobs.js
  function showJobs(list, jobs, dismiss) {
    const old = new Map([...list.children].map((li) => [li.dataset.id, li]));
    list.replaceChildren(...jobs.map((j) => {
      const failed = j.stage === "failed";
      let li = old.get(j.id);
      if (!li || li.classList.contains("failed") !== failed) {
        li = el("li", { className: failed ? "failed" : "" }, el("b"), failed ? dismiss ? el("button", { textContent: t("Dismiss"), onclick: () => dismiss(j.id) }) : "" : el("em"), el("span"));
        if (!failed) li.append(el("progress", { max: 1 }));
        li.dataset.id = j.id;
      }
      li.querySelector("b").textContent = j.title;
      const says = li.querySelector("span");
      if (failed) {
        says.textContent = message(j.error);
        return li;
      }
      says.textContent = [t(STAGES[j.stage] || STAGES.queued), j.setup ? t("the first song also downloads the AI models, about 5 GB") : j.left === null ? "" : remaining(j.left)].filter(Boolean).join(" · ");
      li.querySelector("em").textContent = j.part === null || j.stage === "queued" ? "" : Math.round(j.part * 100) + " %";
      const bar = li.querySelector("progress");
      if (j.part === null) bar.removeAttribute("value");
      else bar.value = j.part;
      return li;
    }));
  }
  var el, STAGES, remaining;
  var init_jobs = __esm({
    "static/jobs.js"() {
      init_i18n();
      el = (tag, props = {}, ...kids) => {
        const e = Object.assign(document.createElement(tag), props);
        e.append(...kids);
        return e;
      };
      STAGES = {
        queued: "Waiting for its turn",
        read: "Reading the file",
        separate: "Taking the voice out",
        listen: "Listening to the singing",
        align: "Timing every word",
        finish: "Finishing up"
      };
      remaining = (s) => s < 50 ? t("ready in less than a minute") : t("ready in about {0} min", Math.max(1, Math.round(s / 60)));
    }
  });

  // static/words.js
  function progress(w, t2) {
    if (t2 <= w.s) return 0;
    if (t2 >= w.e) return 1;
    for (let k = 1; k < w.stops.length; k++) {
      const [t1, p1] = w.stops[k], [t0, p0] = w.stops[k - 1];
      if (t2 < t1) return p0 + (p1 - p0) * (t2 - t0) / (t1 - t0);
    }
    return 1;
  }
  var clamp2, el2, LEAD, HOLD, BREAK, PARTS, Words;
  var init_words = __esm({
    "static/words.js"() {
      clamp2 = (x, a, b) => Math.min(b, Math.max(a, x));
      el2 = (tag, props = {}, ...kids) => {
        const e = Object.assign(document.createElement(tag), props);
        e.append(...kids);
        return e;
      };
      LEAD = 4;
      HOLD = 0.6;
      BREAK = 6;
      PARTS = new Intl.Segmenter();
      Words = class {
        /** `root` holds everything, `box` gets the lines, `ball` bounces, `count` has three dots for long breaks. */
        constructor({ root, box: box2, ball, count }) {
          Object.assign(this, { root, box: box2, ball, count, lines: [], up: [], view: null });
        }
        set({ lines, language }) {
          this.lines = lines;
          this.language = language;
          this.up = lines.map((l, i) => {
            const prev = lines[i - 1], next = lines[i + 1];
            const gap = prev ? l.start - prev.end : l.start;
            const from = gap > BREAK ? l.start - LEAD : prev ? Math.max(prev.end, Math.min(prev.end + HOLD, l.start - 0.25)) : 0;
            return { from, count: gap > BREAK, until: next && next.start - l.end <= BREAK ? Infinity : l.end + 1.5 };
          });
          this.view = null;
        }
        clear() {
          this.set({ lines: [] });
          this.box.replaceChildren();
          this.ball.className = "";
          this.count.className = "";
        }
        /** Call when the size or the style has changed. */
        refresh() {
          this.view = null;
        }
        /** Index of the line on screen, or -1. */
        get line() {
          var _a, _b;
          return (_b = (_a = this.view) == null ? void 0 : _a.i) != null ? _b : -1;
        }
        node(l, style) {
          const d = el2("div", { className: "lyric", lang: this.language });
          l.words.forEach((w, i) => {
            const s = el2("span", { className: "w", textContent: w.t });
            s.dataset.t = w.t;
            s.style.setProperty("--h", (i * 67 + l.n * 40) % 360);
            s.style.setProperty("--r", "".concat((i * 37 + l.n * 11) % 9 - 4, "deg"));
            if (style === "hop") s.replaceChildren(...[...PARTS.segment(w.t)].map((c) => {
              var _a;
              const q = el2("span", { className: "ch", textContent: c.segment });
              q.at = (_a = w.c[c.index]) != null ? _a : w.s;
              q.style.setProperty("--h", (i * 67 + c.index * 24) % 360);
              q.style.setProperty("--r", c.index % 2 ? "9deg" : "-9deg");
              return q;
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
          const pen2 = document.createElement("canvas").getContext("2d");
          pen2.font = "800 100px Bricolage, system-ui, sans-serif";
          this.view.words = [...this.box.firstChild.querySelectorAll(".w")].map((node2, k) => {
            const w = ls[i].words[k], full = pen2.measureText(w.t).width || 1;
            const stops = [...w.c.map((t2, n) => [t2, pen2.measureText(w.t.slice(0, n)).width / full]), [w.e, 1]];
            return __spreadProps(__spreadValues({}, w), { node: node2, stops, x: node2.offsetLeft + node2.offsetWidth / 2, y: node2.offsetTop + node2.offsetHeight * 0.16 });
          });
        }
        draw(t2, style) {
          const ls = this.lines, up = this.up;
          let i = -1;
          while (i + 1 < ls.length && up[i + 1].from <= t2) i++;
          if (i >= 0 && t2 > up[i].until) i = -1;
          if (!this.view || this.view.i !== i) this.show(i, style);
          const left = i >= 0 && up[i].count ? ls[i].start - t2 : 0;
          this.count.className = left > 0 ? "show" : "";
          [...this.count.children].forEach((d, k) => d.className = left < 3 - k ? "off" : "");
          if (i < 0) {
            this.ball.className = "";
            return;
          }
          for (const w of this.view.words) {
            const p = style === "fill" ? progress(w, t2) : +(t2 >= w.s);
            w.node.style.setProperty("--p", (p * 100).toFixed(1) + "%");
            w.node.classList.toggle("done", p >= 1);
            w.node.classList.toggle("on", t2 >= w.s && t2 < w.e);
            if (style === "hop") for (const q of w.node.children) q.classList.toggle("hit", t2 >= q.at);
          }
          if (style === "ball") this.bounce(this.view.words, t2);
        }
        bounce(ws, t2) {
          const size = parseFloat(getComputedStyle(this.root).fontSize);
          let k = -1;
          while (k + 1 < ws.length && ws[k + 1].s <= t2) k++;
          const to = ws[k + 1], from = ws[k];
          let x, y;
          if (!to) {
            x = from.x;
            y = from.y;
          } else {
            const start = from ? from.s : to.s - 0.6, jump = Math.min(to.s - start, 0.7), t0 = to.s - jump;
            const u = clamp2((t2 - t0) / jump, 0, 1), a = from || { x: to.x - size * 1.2, y: to.y };
            x = a.x + (to.x - a.x) * u;
            y = a.y + (to.y - a.y) * u - 4 * u * (1 - u) * size * clamp2(jump * 1.4, 0.25, 0.7);
          }
          this.ball.className = "show";
          const land = from ? Math.max(0, 1 - (t2 - from.s) / 0.13) : 0;
          this.ball.style.transform = "translate(".concat(x, "px,").concat(y, "px) scale(").concat(1 + 0.35 * land, ",").concat(1 - 0.35 * land, ")");
        }
      };
    }
  });

  // static/upload.js
  function send(file, progress2) {
    return new Promise((ok, fail) => {
      const r = new XMLHttpRequest();
      r.open("POST", "/api/songs");
      r.setRequestHeader("X-File-Name", encodeURIComponent(file.name));
      r.upload.onprogress = (e) => progress2(e.loaded / e.total);
      r.onload = () => {
        let d = {};
        try {
          d = JSON.parse(r.response);
        } catch (e) {
        }
        r.status === 200 ? ok(d) : fail(new Error(typeof d.detail === "string" ? message(d.detail) : t("Something went wrong.")));
      };
      r.onerror = () => fail(new Error(t("The karaoke PC can't be reached.")));
      r.send(file);
    });
  }
  function uploads(form, say, done) {
    const input = form.querySelector("input[type=file]");
    let busy = Promise.resolve();
    const add2 = (files) => {
      for (const f of files) busy = busy.then(() => __async(null, null, function* () {
        try {
          const d = yield send(f, (p) => say(t("Adding {0}: {1}%", f.name, Math.round(p * 100)), true));
          say("");
          done(d);
        } catch (e) {
          say("".concat(f.name, ": ").concat(e.message));
        }
      }));
    };
    input.onchange = () => {
      add2([...input.files]);
      input.value = "";
    };
    form.onsubmit = (e) => e.preventDefault();
    addEventListener("dragover", (e) => {
      if (e.dataTransfer.types.includes("Files")) {
        e.preventDefault();
        form.classList.add("over");
      }
    });
    addEventListener("dragleave", (e) => {
      if (!e.relatedTarget) form.classList.remove("over");
    });
    addEventListener("drop", (e) => {
      form.classList.remove("over");
      if (e.dataTransfer.files.length) {
        e.preventDefault();
        add2([...e.dataTransfer.files]);
      }
    });
  }
  var init_upload = __esm({
    "static/upload.js"() {
      init_i18n();
    }
  });

  // static/songbook.js
  function card(s, href, time, ...buttons) {
    const title = name(s);
    return el3(
      "li",
      {},
      el3("div", { className: "pic" }, cover(s), el3("time", { textContent: time })),
      el3("div", { className: "what" }, el3("strong", { title }, href ? el3("a", { href, textContent: title }) : title), el3("small", { textContent: s.artist || "" })),
      ...buttons
    );
  }
  function iconButton(icon, label, onclick, className = "") {
    const b = el3("button", { type: "button", className: "icon " + className, ariaLabel: label, title: label, onclick });
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'.concat(ICONS[icon], '"/></svg>');
    return b;
  }
  function singer(input) {
    input.value = read("singer", "");
    input.maxLength = 24;
    input.onchange = () => write("singer", input.value.trim());
    return () => input.value.trim();
  }
  var el3, name, cover, ICONS, people, clock, entry, read, write, abc, ORDERS, Songbook;
  var init_songbook = __esm({
    "static/songbook.js"() {
      init_i18n();
      el3 = (tag, props = {}, ...kids) => {
        const e = Object.assign(document.createElement(tag), props);
        e.append(...kids);
        return e;
      };
      name = (s) => s.track || s.title;
      cover = (s) => s.cover ? el3("img", { src: "/media/".concat(s.id, "/cover.jpg"), alt: "", loading: "lazy" }) : el3("i", { className: "nocover", textContent: "♪" });
      ICONS = { remove: "M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10 11v5M14 11v5", top: "M12 20V8M6 13l6-6 6 6M5 4h14" };
      people = (singers) => (singers == null ? void 0 : singers.length) ? new Intl.ListFormat(lang, { type: "conjunction" }).format(singers) : "";
      clock = (s) => "".concat(Math.floor(s / 60), ":").concat(String(Math.floor(s % 60)).padStart(2, "0"));
      entry = (s) => (people(s.singers) ? people(s.singers) + ": " : "") + name(s);
      read = (k, d) => {
        var _a;
        try {
          return (_a = JSON.parse(localStorage.getItem("karaoke." + k))) != null ? _a : d;
        } catch (e) {
          return d;
        }
      };
      write = (k, v) => localStorage.setItem("karaoke." + k, JSON.stringify(v));
      abc = new Intl.Collator(lang, { sensitivity: "base", numeric: true });
      ORDERS = {
        added: [() => t("Newest first"), () => 0],
        sung: [() => t("Most sung"), (a, b) => b.sung - a.sung],
        track: [() => t("By title"), (a, b) => abc.compare(name(a), name(b))],
        artist: [() => t("By artist"), (a, b) => !a.artist - !b.artist || abc.compare(a.artist || "", b.artist || "") || abc.compare(name(a), name(b))]
      };
      Songbook = class {
        /** Puts the tools into `tools` and calls `draw(songs)` with what is to be shown. */
        constructor(tools, draw) {
          this.songs = [];
          this.draw = draw;
          this.stars = new Set(read("stars", []));
          this.find = el3("input", { type: "search", autocomplete: "off", placeholder: t("Find a song"), ariaLabel: t("Find a song"), oninput: () => this.show() });
          this.order = el3("select", { ariaLabel: t("Sort"), onchange: () => {
            write("order", this.order.value);
            this.show();
          } }, ...Object.entries(ORDERS).map(([value, [text]]) => el3("option", { value, textContent: text() })));
          this.order.value = read("order", "added") in ORDERS ? read("order", "added") : "added";
          this.language = el3("select", { ariaLabel: t("Language"), onchange: () => this.show() });
          this.only = el3("button", { type: "button", className: "star", textContent: "★ " + t("Favourites"), ariaPressed: "false", onclick: () => {
            this.only.ariaPressed = String(this.only.ariaPressed !== "true");
            this.show();
          } });
          this.tools = tools;
          tools.className = "tools";
          tools.append(this.find, el3("div", {}, this.order, this.language, this.only));
        }
        set(songs) {
          this.songs = songs;
          this.tools.hidden = songs.length < 6;
          const codes = [...new Set(songs.map((s) => s.language).filter(Boolean))].sort(), names = new Intl.DisplayNames(lang, { type: "language" });
          const known = codes.join();
          this.language.hidden = codes.length < 2;
          if (known !== this.known) {
            const was = this.language.value;
            this.known = known;
            this.language.replaceChildren(el3("option", { value: "", textContent: t("All languages") }), ...codes.map((c) => el3("option", { value: c, textContent: names.of(c) })));
            this.language.value = codes.includes(was) ? was : "";
          }
          this.show();
        }
        show() {
          const find = this.find.value.trim().toLowerCase().split(/\s+/), only = this.only.ariaPressed === "true" && !this.tools.hidden, code = this.language.value;
          const some = this.songs.filter((s) => (!only || this.stars.has(s.id)) && (!code || s.language === code) && find.every((w) => "".concat(name(s), " ").concat(s.artist || "", " ").concat(s.title).toLowerCase().includes(w)));
          this.draw(some.sort(ORDERS[this.order.value][1]));
        }
        /** The star of one song. */
        star(s) {
          const b = el3("button", { type: "button", className: "star", textContent: "★", ariaLabel: t("Favourite: {0}", name(s)), ariaPressed: String(this.stars.has(s.id)) });
          b.onclick = () => {
            const on = !this.stars.delete(s.id);
            if (on) this.stars.add(s.id);
            write("stars", [...this.stars]);
            b.ariaPressed = String(on);
            if (this.only.ariaPressed === "true") this.show();
          };
          return b;
        }
      };
    }
  });

  // static/taps.js
  var AHEAD, Taps;
  var init_taps = __esm({
    "static/taps.js"() {
      init_songbook();
      AHEAD = 4;
      Taps = class {
        /** `player` has time() of the song, start(at), end() and save(lines). */
        constructor(root, player) {
          Object.assign(this, { root, player, on: false, list: root.querySelector("ol"), error: root.querySelector("#tap-error") });
          root.addEventListener("pointerdown", (e) => {
            if (!e.target.closest("button")) this.tap();
          });
          root.querySelector("#tap-back").onclick = () => this.back();
          root.querySelector("#tap-stop").onclick = () => this.stop();
          root.querySelector("#tap-done").onclick = () => this.save();
        }
        begin(lines, from) {
          this.lines = lines.map((l) => ({ text: l.text, start: l.start, end: l.end, tapped: false }));
          this.was = lines;
          this.from = this.at = from;
          this.on = true;
          this.root.hidden = false;
          this.error.textContent = "";
          this.show();
          this.player.start(lines[from].start - AHEAD);
        }
        show() {
          this.list.replaceChildren(...[-1, 0, 1, 2].map((d) => {
            var _a, _b;
            return el3("li", { className: d ? "" : "due", textContent: (_b = (_a = this.lines[this.at + d]) == null ? void 0 : _a.text) != null ? _b : " " });
          }));
          this.root.querySelector("#tap-done").disabled = this.at === this.from;
        }
        tap() {
          const l = this.lines[this.at], t2 = this.player.time();
          if (!this.on || !l || this.busy || this.at > this.from && t2 < this.lines[this.at - 1].start + 0.3) return;
          const long = this.was[this.at].end - this.was[this.at].start;
          Object.assign(l, { start: t2, end: t2 + long, tapped: true });
          this.at++;
          this.list.classList.remove("hit");
          void this.list.offsetWidth;
          this.list.classList.add("hit");
          this.show();
          if (this.at === this.lines.length) this.save();
        }
        /** Takes the last tap back and plays the song from shortly before it. */
        back() {
          if (this.busy) return;
          if (this.at > this.from) {
            this.at--;
            const { start, end } = this.was[this.at];
            Object.assign(this.lines[this.at], { tapped: false, start, end });
          }
          const before = this.lines[this.at - 1];
          this.show();
          this.player.start(Math.max(before ? before.start : 0, this.lines[this.at].start - AHEAD, 0));
        }
        save() {
          return __async(this, null, function* () {
            if (this.busy) return;
            if (this.at === this.from) return this.stop();
            this.busy = true;
            this.error.textContent = "";
            try {
              yield this.player.save(this.lines);
              this.stop();
            } catch (e) {
              this.error.textContent = e.message;
            } finally {
              this.busy = false;
            }
          });
        }
        stop() {
          this.on = false;
          this.root.hidden = true;
          this.player.end();
        }
        key(e) {
          if (e.key === " " || e.key === "Enter" && e.target.tagName !== "BUTTON") {
            e.preventDefault();
            if (!e.repeat) this.tap();
          } else if (e.key === "Backspace") {
            e.preventDefault();
            this.back();
          } else if (e.key === "Escape") this.stop();
        }
      };
    }
  });

  // static/use.js
  var PARTS2, read2, Use;
  var init_use = __esm({
    "static/use.js"() {
      init_i18n();
      init_songbook();
      PARTS2 = { voice: () => t("Singing"), drums: () => t("Drums"), guitar: () => t("Guitar") };
      read2 = (k, d) => {
        var _a;
        try {
          return (_a = JSON.parse(localStorage.getItem("karaoke." + k))) != null ? _a : d;
        } catch (e) {
          return d;
        }
      };
      Use = class {
        /** Shows the choice in each of `places` and calls `changed()` when it is made. */
        constructor(places, changed) {
          const known = (p) => p in PARTS2;
          this.changed = changed;
          this.mode = read2("use", "") === "learn" ? "learn" : "perform";
          this.mine = [].concat(read2("mine", ["voice"])).filter(known);
          this.lesson = known(read2("lesson", "")) ? read2("lesson", "") : "drums";
          this.places = places.map((place) => {
            const tabs = el3("div", { className: "tabs" }, ...[["perform", t("Perform")], ["learn", t("Learn")]].map(([value, textContent]) => el3("button", { type: "button", value, textContent, onclick: () => this.set({ mode: value }) })));
            const hint = el3("p"), picks = el3("div", { className: "picks" }, ...Object.keys(PARTS2).map((value) => el3("button", { type: "button", value, textContent: PARTS2[value](), onclick: () => this.pick(value) })));
            place.append(tabs, hint, picks);
            return { tabs, hint, picks };
          });
          this.show();
        }
        get learning() {
          return this.mode === "learn";
        }
        /** Whether the person does this part, so that it has a slider of its own. */
        has(part) {
          return this.learning ? this.lesson === part : this.mine.includes(part);
        }
        /** Whether the instruments have to be taken apart for this. */
        get apart() {
          return this.learning || this.mine.some((p) => p !== "voice");
        }
        get summary() {
          return this.learning ? t("Learning: {0}", PARTS2[this.lesson]()) : this.mine.length ? t("You: {0}", people(this.mine.map((p) => PARTS2[p]()))) : t("Just listening");
        }
        pick(part) {
          if (this.learning) this.set({ lesson: part });
          else this.set({ mine: Object.keys(PARTS2).filter((p) => p === part !== this.mine.includes(p)) });
        }
        set(what) {
          Object.assign(this, what);
          try {
            for (const [k, v] of [["use", this.mode], ["mine", this.mine], ["lesson", this.lesson]]) localStorage.setItem("karaoke." + k, JSON.stringify(v));
          } catch (e) {
          }
          this.show();
          this.changed();
        }
        show() {
          for (const { tabs, hint, picks } of this.places) {
            for (const b of tabs.children) b.setAttribute("aria-pressed", b.value === this.mode);
            for (const b of picks.children) b.setAttribute("aria-pressed", this.has(b.value));
            hint.textContent = this.learning ? t("What do you want to learn? The notes are written down by ear, with some mistakes.") : t("What do you do yourself? The song plays the rest.");
          }
        }
      };
    }
  });

  // static/notes.js
  function frets(name2) {
    if (OPEN[name2]) return OPEN[name2];
    const minor = name2.endsWith("m"), root = NAMES.indexOf(minor ? name2.slice(0, -1) : name2), onE = (root + 8) % 12, onA = (root + 3) % 12;
    return onE <= onA ? [0, 2, 2, minor ? 0 : 1, 0, 0].map((f) => f + onE) : [-1, 0, 2, 2, minor ? 1 : 2, 0].map((f) => f < 0 ? f : f + onA);
  }
  function moved(name2, by) {
    const minor = name2.endsWith("m"), root = NAMES.indexOf(minor ? name2.slice(0, -1) : name2);
    return NAMES[((root + by) % 12 + 12) % 12] + (minor ? "m" : "");
  }
  function first(list, end) {
    let a = 0, b = list.length;
    while (a < b) {
      const m = a + b >> 1;
      if (end(list[m])) b = m;
      else a = m + 1;
    }
    return a;
  }
  var SPOT, TEXT, QUIET, LINE, RAISED, LANES, NAMES, OPEN, Notes;
  var init_notes = __esm({
    "static/notes.js"() {
      init_i18n();
      SPOT = "#ffc531";
      TEXT = "#eef4ef";
      QUIET = "#9db7b8";
      LINE = "#2b4d57";
      RAISED = "#14323b";
      LANES = { cymbals: [() => t("Cymbals"), "#ffc531"], toms: [() => t("Toms"), "#c9a4ff"], snare: [() => t("Snare"), "#ff8f70"], kick: [() => t("Kick"), "#6fd3c7"] };
      NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
      OPEN = { C: [-1, 3, 2, 0, 1, 0], D: [-1, -1, 0, 2, 3, 2], E: [0, 2, 2, 1, 0, 0], G: [3, 2, 0, 0, 0, 3], A: [-1, 0, 2, 2, 2, 0], Am: [-1, 0, 2, 2, 1, 0], Dm: [-1, -1, 0, 2, 3, 1], Em: [0, 2, 2, 0, 0, 0] };
      Notes = class {
        constructor(canvas, kit) {
          this.canvas = canvas;
          this.kit = kit;
          this.pen = canvas.getContext("2d");
          this.data = null;
        }
        set(data) {
          var _a;
          this.data = data;
          (_a = this.kit) == null ? void 0 : _a.set(data);
        }
        /** `lesson` is the part, `key` how far the song was moved, `loop` what is repeated. */
        draw(now, lesson, key, loop) {
          var _a;
          const c = this.canvas, sharp = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight, pen2 = this.pen;
          if (c.width !== Math.round(w * sharp) || c.height !== Math.round(h * sharp)) {
            c.width = Math.round(w * sharp);
            c.height = Math.round(h * sharp);
          }
          pen2.setTransform(sharp, 0, 0, sharp, 0, 0);
          pen2.clearRect(0, 0, w, h);
          if (!this.data || w < 50 || h < 40) return;
          const rem = parseFloat(getComputedStyle(document.documentElement).fontSize), line = lesson === "drums" ? Math.max(5.6 * rem, w * 0.16) : w * 0.18;
          if (lesson === "drums" && ((_a = this.kit) == null ? void 0 : _a.on)) return this.kit.draw(pen2, w, h, rem, now);
          const view = { w, h, rem, line, now, key, wide: (w - line) / (lesson === "drums" ? 3.5 : lesson === "voice" ? 5 : 8) };
          view.x = (at) => line + (at - now) * view.wide;
          view.from = now - line / view.wide;
          view.to = now + (w - line) / view.wide;
          const some = lesson === "drums" ? Object.values(this.data.drums).some((l) => l.length) : this.data[lesson === "guitar" ? "chords" : "voice"].length;
          if (!some) {
            this.text(t("No notes were found for this part."), w / 2, h / 2, 1.2 * rem, QUIET, "center");
            return;
          }
          this[lesson](view);
          if (loop) {
            const a = Math.max(0, view.x(loop.from)), b = loop.to ? Math.min(w, view.x(loop.to)) : w, top = lesson === "guitar" ? h * 0.68 : 0;
            pen2.fillStyle = "#0b2027b0";
            if (a > 0) pen2.fillRect(0, top, Math.min(a, w), h - top);
            if (b < w) pen2.fillRect(Math.max(0, b), top, w, h - top);
            pen2.fillStyle = SPOT;
            for (const at of [loop.from, loop.to]) if (at !== void 0) pen2.fillRect(view.x(at) - 1, top, 2, h - top);
          }
        }
        text(text, x, y, size, color = TEXT, align = "left", weight = 700) {
          const pen2 = this.pen;
          pen2.font = "".concat(weight, " ").concat(size, "px Bricolage, system-ui, sans-serif");
          pen2.textAlign = align;
          pen2.textBaseline = "middle";
          pen2.fillStyle = color;
          pen2.fillText(text, x, y);
        }
        box(x, y, w, h, r, color) {
          const pen2 = this.pen;
          pen2.fillStyle = color;
          pen2.beginPath();
          pen2.roundRect(x, y, Math.max(1, w), h, r);
          pen2.fill();
        }
        due(v, top = 0) {
          this.pen.fillStyle = SPOT;
          this.pen.fillRect(v.line - 1.5, top, 3, v.h - top);
        }
        drums(v) {
          const { pen: pen2 } = this, names = Object.keys(LANES), high = v.h / names.length;
          this.due(v);
          names.forEach((name2, i) => {
            const [label, color] = LANES[name2], hits = this.data.drums[name2], y = high * (i + 0.5), size = Math.min(high * 0.36, v.rem * 1.7, v.w * 0.034);
            pen2.fillStyle = LINE;
            pen2.fillRect(0, y - 0.5, v.w, 1);
            let last = 9;
            for (let k = first(hits, (n) => n[0] > v.from); k < hits.length && hits[k][0] < v.to; k++) {
              const [at, loud] = hits[k], x = v.x(at), r = size * (0.55 + 0.45 * loud), past = at < v.now;
              if (past) last = v.now - at;
              pen2.globalAlpha = past ? 0.25 : 1;
              if (name2 === "cymbals") {
                pen2.strokeStyle = color;
                pen2.lineWidth = r * 0.36;
                pen2.lineCap = "round";
                pen2.beginPath();
                pen2.moveTo(x - r * 0.6, y - r * 0.6);
                pen2.lineTo(x + r * 0.6, y + r * 0.6);
                pen2.moveTo(x + r * 0.6, y - r * 0.6);
                pen2.lineTo(x - r * 0.6, y + r * 0.6);
                pen2.stroke();
              } else {
                pen2.fillStyle = color;
                pen2.beginPath();
                pen2.arc(x, y, r * 0.8, 0, 7);
                pen2.fill();
              }
            }
            pen2.globalAlpha = Math.max(0, 1 - last / 0.15);
            pen2.strokeStyle = color;
            pen2.lineWidth = 4;
            pen2.beginPath();
            pen2.arc(v.line, y, size * (1 + last * 3), 0, 7);
            pen2.stroke();
            pen2.globalAlpha = 1;
            const wide = Math.min(v.line - size * 1.5, 5.4 * v.rem), tall = Math.min(2 * v.rem, high - 2);
            this.box(0, y - tall / 2, wide, tall, Math.min(6, tall / 3), RAISED);
            this.text(label(), wide / 2, y, Math.min(v.rem, wide / 5.2, tall * 0.72), color, "center");
          });
        }
        voice(v) {
          const { pen: pen2 } = this, all = this.data.voice, sorted = all.map((n) => n[2]).sort((a, b) => a - b), pick = (p) => sorted[Math.floor((sorted.length - 1) * p)];
          const low = pick(0.04) - 2, high = Math.max(pick(0.96) + 2, low + 12), step = v.h / (high - low + 1), y = (n) => v.h - (Math.min(high, Math.max(low, n)) - low + 1) * step;
          for (let n = low; n <= high; n++) if ((n + v.key + 120) % 12 === 0) {
            pen2.fillStyle = LINE;
            pen2.fillRect(0, y(n) + step / 2, v.w, 1);
            this.text("C", 0.2 * v.rem, y(n) + step / 2 - v.rem * 0.7, 0.85 * v.rem, QUIET);
          }
          this.due(v);
          for (let k = first(all, (n) => n[1] > v.from); k < all.length && all[k][0] < v.to; k++) {
            const [a, b, n] = all[k], on = v.now >= a && v.now < b, tall = Math.max(7, step * 0.9);
            pen2.globalAlpha = b < v.now ? 0.3 : 1;
            this.box(v.x(a), y(n) + step / 2 - tall / 2, (b - a) * v.wide - 2, tall, tall / 2, on ? SPOT : "#6fd3c7");
            pen2.globalAlpha = 1;
            if (on) this.text(NAMES[((n + v.key) % 12 + 12) % 12], v.line - v.rem * 0.6, y(n) + step / 2, 1.5 * v.rem, SPOT, "right", 800);
          }
        }
        guitar(v) {
          const { pen: pen2 } = this, all = this.data.chords, top = v.h * 0.68, lane = v.h - top, now = first(all, (n) => n[1] > v.now), name2 = (k) => moved(all[k][2], v.key);
          pen2.fillStyle = RAISED;
          pen2.fillRect(0, top, v.w, lane);
          for (let k = first(all, (n) => n[1] > v.from); k < all.length && all[k][0] < v.to; k++) {
            const [a, b] = all[k], on = v.now >= a && v.now < b, x = v.x(a), wide = (b - a) * v.wide;
            pen2.globalAlpha = b < v.now ? 0.3 : 1;
            this.box(x + 1, top + 4, wide - 3, lane - 8, 6, on ? SPOT : LINE);
            if (x + wide > 2.6 * v.rem) this.text(name2(k), Math.max(x, 0) + 0.5 * v.rem, top + lane / 2, Math.min(lane * 0.5, 1.6 * v.rem), on ? "#1d1600" : TEXT);
            pen2.globalAlpha = 1;
          }
          this.due(v, top);
          const size = Math.min(top * 0.95, v.w / (v.w < 32 * v.rem ? 2 : 4.2)), count = Math.min(4, Math.floor(v.w / size));
          for (let i = 0; i < count && now + i < all.length; i++) {
            const on = i === 0 && all[now][0] <= v.now;
            pen2.globalAlpha = on ? 1 : 0.62;
            this.shape(name2(now + i), (v.w - count * size) / 2 + i * size, 0, size, on ? SPOT : TEXT);
            pen2.globalAlpha = 1;
          }
        }
        /** A chord as the left hand sees it: six strings, the lowest on the left. */
        shape(name2, x, y, size, color) {
          const { pen: pen2 } = this, f = frets(name2), used = f.filter((n) => n > 0), base = Math.max(...used) > 4 ? Math.min(...used) : 1, gap = size * 0.1, left = x + size * 0.28, top = y + size * 0.34, deep = size * 0.145;
          this.text(name2, x + size * 0.53, y + size * 0.11, size * 0.19, color, "center", 800);
          pen2.strokeStyle = QUIET;
          pen2.lineWidth = Math.max(1, size * 8e-3);
          for (let s = 0; s < 6; s++) {
            pen2.beginPath();
            pen2.moveTo(left + s * gap, top);
            pen2.lineTo(left + s * gap, top + 4 * deep);
            pen2.stroke();
          }
          for (let n = 0; n < 5; n++) {
            pen2.lineWidth = n === 0 && base === 1 ? size * 0.03 : Math.max(1, size * 8e-3);
            pen2.beginPath();
            pen2.moveTo(left, top + n * deep);
            pen2.lineTo(left + 5 * gap, top + n * deep);
            pen2.stroke();
          }
          if (base > 1) this.text(String(base), left - gap * 0.8, top + deep / 2, size * 0.085, TEXT, "right");
          f.forEach((n, s) => {
            if (n > 0) {
              pen2.fillStyle = color;
              pen2.beginPath();
              pen2.arc(left + s * gap, top + (n - base + 0.5) * deep, gap * 0.42, 0, 7);
              pen2.fill();
            } else this.text(n ? "×" : "○", left + s * gap, top - size * 0.06, size * 0.075, QUIET, "center");
          });
        }
      };
    }
  });

  // static/kit.js
  function spread(drums, has) {
    const out = {}, give = (piece, n) => piece && (out[piece] || (out[piece] = [])).push(n), toms = TOMS.filter(has);
    for (const n of drums.cymbals) give(INSTEAD[n[2] || "hh"].find(has), n);
    for (const name2 of ["snare", "kick"]) if (has(name2)) for (const n of drums[name2]) give(name2, n);
    const tones = drums.toms.map((n) => n[2] || 0).filter(Boolean).sort((a, b) => a - b), low = tones[Math.floor(tones.length * 0.1)], high = tones[Math.floor(tones.length * 0.9)];
    for (const n of drums.toms) {
      const apart = high > low * 1.3 && n[2], place = apart ? Math.log(high / n[2]) / Math.log(high / low) : 0;
      give(toms[Math.min(toms.length - 1, Math.max(0, Math.floor(place * toms.length)))], n);
    }
    return out;
  }
  var PIECES, TOMS, AHEAD2, INSTEAD, Kit;
  var init_kit = __esm({
    "static/kit.js"() {
      init_i18n();
      init_songbook();
      PIECES = {
        hihat: [() => t("Hi-hat"), "#ffc531", 0.15, 0.6, 1],
        crash: [() => t("Crash"), "#ffa24d", 0.28, 0.36, 1.15],
        ride: [() => t("Ride"), "#ffe9a8", 0.85, 0.5, 1.25],
        tom1: [() => t("Tom {0}", 1), "#c9a4ff", 0.44, 0.42, 0.9],
        tom2: [() => t("Tom {0}", 2), "#b184f5", 0.6, 0.42, 1],
        tom3: [() => t("Tom {0}", 3), "#9a66e8", 0.74, 0.78, 1.2],
        snare: [() => t("Snare"), "#ff8f70", 0.31, 0.78, 1.1],
        kick: [() => t("Kick"), "#6fd3c7", 0.52, 0.85, 1.5]
      };
      TOMS = ["tom1", "tom2", "tom3"];
      AHEAD2 = 2;
      INSTEAD = { hh: ["hihat", "ride", "crash"], ride: ["ride", "hihat", "crash"], crash: ["crash", "ride", "hihat"] };
      Kit = class {
        /** `tools` gets the buttons for arranging the kit on `canvas`. */
        constructor(canvas, tools) {
          var _a;
          let saved;
          try {
            saved = JSON.parse(localStorage.getItem("karaoke.kit"));
          } catch (e) {
          }
          this.canvas = canvas;
          this.tools = tools;
          this.on = !!(saved == null ? void 0 : saved.on);
          this.arranging = false;
          this.places = {};
          this.data = null;
          for (const [id, [, , x, y]] of Object.entries(PIECES)) {
            const p = (_a = saved == null ? void 0 : saved.places) == null ? void 0 : _a[id], inside = (n) => typeof n === "number" && n >= 0 && n <= 1;
            this.places[id] = p && inside(p.x) && inside(p.y) ? { x: p.x, y: p.y, off: !!p.off } : { x, y, off: false };
          }
          this.names = el3("div", { className: "pieces" }, ...Object.keys(PIECES).map((id) => el3("button", { type: "button", value: id, textContent: PIECES[id][0](), onclick: () => {
            this.places[id].off = !this.places[id].off;
            this.keep();
          } })));
          tools.append(
            el3("p", { textContent: t("Drag each drum to where yours stands. Tap a name to add or remove it.") }),
            this.names,
            el3(
              "div",
              {},
              el3("button", { type: "button", textContent: t("Reset"), onclick: () => {
                for (const [id, [, , x, y]] of Object.entries(PIECES)) this.places[id] = { x, y, off: false };
                this.keep();
              } }),
              el3("button", { type: "button", className: "main", textContent: t("Done"), onclick: () => this.arrange(false) })
            )
          );
          let held = null;
          canvas.addEventListener("pointerdown", (e) => {
            if (!this.arranging) return;
            const { x, y, w, h } = this.at(e), far = (id) => Math.hypot(this.places[id].x * w - x, (this.places[id].y * h - y) * 1.4), near = this.pieces().sort((a, b) => far(a) - far(b))[0];
            if (!near || far(near) > this.size(w, h, near) * 1.5) return;
            held = { id: near, x: this.places[near].x - x / w, y: this.places[near].y - y / h };
            canvas.setPointerCapture(e.pointerId);
            e.preventDefault();
          });
          canvas.addEventListener("pointermove", (e) => {
            if (!held) return;
            const { x, y, w, h } = this.at(e), within = (n, a, b) => Math.min(b, Math.max(a, n));
            Object.assign(this.places[held.id], { x: within(held.x + x / w, 0.04, 0.96), y: within(held.y + y / h, 0.15, 0.95) });
          });
          for (const end of ["pointerup", "pointercancel"]) canvas.addEventListener(end, () => {
            if (held) {
              held = null;
              this.keep();
            }
          });
          this.keep();
        }
        at(e) {
          const b = this.canvas.getBoundingClientRect();
          return { x: e.clientX - b.left, y: e.clientY - b.top, w: b.width, h: b.height };
        }
        pieces() {
          return Object.keys(PIECES).filter((id) => !this.places[id].off);
        }
        size(w, h, id) {
          return Math.min(w * 0.075, h * 0.13) * PIECES[id][4];
        }
        keep() {
          try {
            localStorage.setItem("karaoke.kit", JSON.stringify({ on: this.on, places: this.places }));
          } catch (e) {
          }
          for (const b of this.names.children) b.setAttribute("aria-pressed", !this.places[b.value].off);
          this.set(this.data);
        }
        set(data) {
          this.data = data;
          this.parts = data ? spread(data.drums, (id) => !this.places[id].off) : {};
        }
        arrange(on) {
          this.arranging = on;
          this.tools.hidden = !on;
          this.canvas.parentNode.classList.toggle("arranging", on);
        }
        /** `pen` draws `w` by `h` pixels. */
        draw(pen2, w, h, rem, now) {
          for (const id of this.pieces().sort((a, b) => this.places[a].y - this.places[b].y)) {
            const [name2, color] = PIECES[id], x = this.places[id].x * w, y = this.places[id].y * h, r = this.size(w, h, id), hits = this.parts[id] || [], cymbal = id in { hihat: 1, crash: 1, ride: 1 };
            let a = 0, b = hits.length;
            while (a < b) {
              const m = a + b >> 1;
              if (hits[m][0] > now - 0.2) b = m;
              else a = m + 1;
            }
            const struck = hits[a] && hits[a][0] <= now ? 1 - (now - hits[a][0]) / 0.2 : 0, flat = id === "kick" ? 0.95 : cymbal ? 0.34 : 0.5;
            if (!this.arranging) {
              pen2.globalAlpha = 0.18;
              pen2.fillStyle = color;
              pen2.fillRect(x - 1, 0, 2, y);
            }
            pen2.globalAlpha = 0.25 + 0.75 * struck;
            pen2.fillStyle = color;
            pen2.beginPath();
            pen2.ellipse(x, y, r * (1 + 0.12 * struck), r * flat * (1 + 0.12 * struck), 0, 0, 7);
            pen2.fill();
            pen2.globalAlpha = 1;
            pen2.strokeStyle = color;
            pen2.lineWidth = cymbal ? 3 : 5;
            pen2.stroke();
            if (cymbal) {
              pen2.fillStyle = color;
              pen2.beginPath();
              pen2.ellipse(x, y, r * 0.16, r * 0.09, 0, 0, 7);
              pen2.fill();
            }
            const size = Math.min(rem * 0.95, r * 0.5);
            pen2.font = "700 ".concat(size, "px Bricolage, system-ui, sans-serif");
            pen2.textAlign = "center";
            pen2.textBaseline = "middle";
            pen2.lineWidth = size * 0.3;
            pen2.strokeStyle = "#0b2027";
            const low = Math.min(h - size * 0.6, y + (id === "kick" ? 0 : r * flat + size * 0.8));
            pen2.strokeText(name2(), x, low);
            pen2.fillStyle = "#eef4ef";
            pen2.fillText(name2(), x, low);
          }
          if (this.arranging) return;
          for (const id of this.pieces()) {
            const color = PIECES[id][1], x = this.places[id].x * w, y = this.places[id].y * h, r = this.size(w, h, id);
            for (const [at, loud] of this.parts[id] || []) {
              if (at <= now) continue;
              const up = y - (at - now) / AHEAD2 * h;
              if (up < -r) break;
              const wide = r * (0.45 + 0.4 * loud), tall = Math.max(5, r * 0.17);
              pen2.fillStyle = color;
              pen2.beginPath();
              pen2.roundRect(x - wide, up - tall, 2 * wide, 2 * tall, tall);
              pen2.fill();
              pen2.lineWidth = 1.5;
              pen2.strokeStyle = "#0b2027";
              pen2.stroke();
            }
          }
        }
      };
    }
  });

  // static/app.js
  var require_app = __commonJS({
    "static/app.js"(exports) {
      init_show();
      init_sync();
      init_jobs();
      init_words();
      init_upload();
      init_songbook();
      init_taps();
      init_use();
      init_notes();
      init_kit();
      init_i18n();
      translatePage();
      chooseLanguage(document.querySelector("#speak select"));
      var $ = (s) => document.querySelector(s);
      var clamp3 = (x, a, b) => Math.min(b, Math.max(a, x));
      function api(path, method = "GET", body) {
        return __async(this, null, function* () {
          let r;
          try {
            r = yield fetch("/api/" + path, { method, headers: body ? { "Content-Type": "application/json" } : {}, body: body && JSON.stringify(body) });
          } catch (e) {
            throw new Error(t("The karaoke server isn't running. Start it again and reload."));
          }
          const d = yield r.json().catch(() => null);
          if (!r.ok) throw new Error(typeof (d == null ? void 0 : d.detail) === "string" ? message(d.detail) : t("Something went wrong."));
          return d;
        });
      }
      var timer;
      var who = singer($("#singer"));
      var book = new Songbook($("#tools"), (songs) => {
        const now2 = JSON.stringify([songs, nextUp.map((s) => [s.id, s.singers]), who()]);
        if (now2 === book.drawn) return;
        book.drawn = now2;
        $("#songs").replaceChildren(...songs.map((s) => {
          const at = nextUp.findIndex((n) => n.id === s.id), joins = at >= 0 && who() && !nextUp[at].singers.includes(who());
          return card(
            s,
            "#" + s.id,
            clock(s.duration),
            book.star(s),
            el3("button", { className: "pick", textContent: at < 0 ? t("Queue") : joins ? t("Join in") : t("No. {0}", at + 1), disabled: at >= 0 && !joins, onclick: () => api("next", "POST", { id: s.id, singer: who() }).catch(sorry) }),
            iconButton("remove", t("Remove"), () => __async(null, null, function* () {
              if (confirm(t("Remove “{0}” from your songbook?", name(s)))) {
                yield api("songs/" + s.id, "DELETE").catch(sorry);
                refresh();
              }
            }), "drop-it")
          );
        }));
      });
      $("#singer").addEventListener("change", () => book.show());
      var sorry = (e) => {
        $("#add-error").className = "";
        $("#add-error").textContent = e.message;
      };
      function refresh() {
        return __async(this, null, function* () {
          clearTimeout(timer);
          let d;
          try {
            d = yield api("songs");
          } catch (e) {
            $("#add-error").textContent = e.message;
            timer = setTimeout(refresh, 4e3);
            return;
          }
          showJobs($("#jobs"), d.jobs, (id) => __async(null, null, function* () {
            yield api("songs/" + id, "DELETE").catch(sorry);
            refresh();
          }));
          $("#book").hidden = !d.songs.length;
          book.set(d.songs);
          if (d.jobs.some((j) => j.stage !== "failed")) timer = setTimeout(refresh, 1e3);
        });
      }
      uploads($("#add"), (text, calm) => {
        $("#add-error").textContent = text;
        $("#add-error").className = calm ? "calm" : "";
      }, (d) => {
        if (d.ready && stage.hidden) location.hash = d.id;
        else refresh();
      });
      api("settings").then((s) => {
        $("#online input").checked = s.online;
        $("#online").hidden = !["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
      }, () => {
      });
      $("#online input").onchange = (e) => api("settings", "PUT", { online: e.target.checked }).catch((err) => {
        e.target.checked = !e.target.checked;
        $("#add-error").textContent = err.message;
      });
      var stage = $("#stage");
      var video = $("#video");
      var words2 = new Words({ root: $("#lyrics"), box: $("#lines"), ball: $("#ball"), count: $("#count") });
      var save = (k, v) => localStorage.setItem("karaoke." + k, v);
      var load = (k, d) => {
        var _a;
        return (_a = localStorage.getItem("karaoke." + k)) != null ? _a : d;
      };
      var key = 0;
      var speed = 100;
      var apart = false;
      var singers = [];
      var rate = 1;
      var loop = null;
      var ctx;
      var gains;
      var song = null;
      var buffers = null;
      var sources = [];
      var playing = false;
      var startedAt = 0;
      var position = 0;
      var nudge = 0;
      var frame;
      var ears;
      var heard;
      var turn = 0;
      var use = new Use([$("#use"), $("#doing-what")], used);
      var kit = new Kit($("#notes"), $("#arrange"));
      var notes = new Notes($("#notes"), kit);
      var party = new Party($("#party"));
      var scene = $("#scene");
      var pen2d = scene.getContext("2d");
      var filmed = (b) => b === "video" || b === "dim";
      var wished = "video";
      var insists = false;
      function setStage(at) {
        let back = use.learning ? "plain" : wished;
        if (song && filmed(back) && !insists && (!song.video || (song.still || []).some(([a, b]) => at >= a && at < b))) {
          const all = Object.keys(SCENES);
          back = all[[...song.id].reduce((n, c) => n + c.charCodeAt(0), 0) % all.length];
        }
        if (stage.dataset.back === back) return false;
        stage.dataset.back = back;
        words2.refresh();
        return true;
      }
      var usesVideo = () => (song == null ? void 0 : song.video) && filmed(stage.dataset.back);
      function audio() {
        if (ctx) return;
        if (navigator.audioSession) navigator.audioSession.type = "playback";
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
        gains.instrumental.gain.value = music;
        gains.vocals.gain.value = +$("#voice").value;
        for (const p of ["drums", "guitar"]) gains[p].gain.value = use.has(p) ? +$("#" + p).value : music;
      }
      var now = (ms) => playing && startedAt !== null ? clamp3((heard.heard(ms) - startedAt) * rate, position, song.duration) : position;
      var picture = new Picture(video, (ms) => playing && startedAt !== null ? (heard.heard(ms) - startedAt) * rate : position, () => lighten());
      function lighten() {
        if (!(song == null ? void 0 : song.small) || video.src.endsWith(song.small)) return;
        try {
          localStorage.setItem("karaoke.light", 1);
        } catch (e) {
        }
        video.src = "/media/".concat(song.id, "/").concat(song.small);
      }
      function halt() {
        for (const s of sources) {
          s.onended = null;
          try {
            s.stop();
          } catch (e) {
          }
        }
        sources = [];
      }
      function play() {
        return __async(this, arguments, function* (from = position) {
          if (!buffers) return;
          if (!$("#synctest").hidden) check(false);
          const me = ++turn;
          halt();
          if (from >= song.duration - 0.3) from = 0;
          position = from;
          startedAt = null;
          playing = true;
          setStage(from);
          $("#big-play").hidden = $("#finale").hidden = true;
          stage.classList.remove("over");
          icon();
          wake();
          yield Promise.all([ctx.resume(), usesVideo() && picture.cue(from)]);
          if (me !== turn || !buffers) return;
          heard.reset();
          const at = ctx.currentTime + 0.08;
          rate = song.speed / 100;
          startedAt = at - from / rate;
          sound(at);
          share(true);
          setTimeout(fetchAhead, 3e3);
          if (usesVideo()) setTimeout(() => me === turn && picture.roll(), Math.max(0, (at - heard.heard()) * 1e3 - 30));
        });
      }
      function sound(at) {
        sources = Object.keys(gains).filter((k) => buffers[k]).map((k) => {
          const s = ctx.createBufferSource();
          s.buffer = buffers[k];
          s.connect(gains[k]);
          s.connect(k === "vocals" ? ears.voice : ears.music);
          s.start(at, at - startedAt);
          return s;
        });
        sources[0].onended = finish;
      }
      var signed = (n) => (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n);
      var keyTimer;
      var keyTurn = 0;
      function showKey(text = "") {
        $("#key output").textContent = signed(key);
        $("#key small").textContent = text;
      }
      function setKey(k) {
        if (!song || !buffers) return;
        key = clamp3(k, -6, 6);
        showKey(t("Changing the key…"));
        share();
        change(500);
      }
      function change(wait) {
        clearTimeout(keyTimer);
        const me = ++keyTurn, s = song, want = { key, speed, apart };
        keyTimer = setTimeout(() => __async(null, null, function* () {
          try {
            const next = yield decoded(sounds(s.id, want.key, want.apart, want.speed));
            if (me !== keyTurn || song !== s) return;
            const tuned = s.key !== want.key, at = ctx.currentTime + 0.1;
            buffers = next;
            Object.assign(s, want);
            mixer();
            if (playing && startedAt !== null && (at - startedAt) * rate < s.duration - 0.5) {
              const there = (at - startedAt) * rate;
              for (const old of sources) {
                old.onended = null;
                old.stop(at);
              }
              rate = s.speed / 100;
              startedAt = at - there / rate;
              sound(at);
            }
            showKey();
            showSpeed();
            busy();
            share();
            if (tuned) api("songs/".concat(s.id, "/key"), "PUT", { key: want.key }).catch(() => {
            });
          } catch (e) {
            if (me !== keyTurn || song !== s) return;
            const tuning = key !== s.key;
            ({ key, speed, apart } = s);
            showKey(tuning ? e.message : "");
            showSpeed();
            busy(tuning ? "" : e.message);
            share();
          }
        }), wait);
      }
      var busy = (text = "") => {
        $("#busy").textContent = text;
      };
      var memory = (id) => id === "music" ? id : use.learning ? "learn." + id : use.has(id) ? id : "along." + id;
      function mixer() {
        for (const id of ["music", "voice", "drums", "guitar"]) $("#" + id).value = load(memory(id), id !== "music" && !use.learning && use.has(id) ? 0 : 1);
        for (const p of ["drums", "guitar"]) $("#".concat(p, "-vol")).hidden = !((song == null ? void 0 : song.apart) && use.has(p));
        levels();
      }
      var suits = 0;
      function suit() {
        return __async(this, null, function* () {
          const me = ++suits, s = song, gone = () => me !== suits || song !== s;
          if (!s || !buffers) return;
          notes.set(s.notes);
          if (!use.apart || s.apart && (!use.learning || s.notes)) {
            if (speed === s.speed) busy();
            return;
          }
          busy(t("Loading the song…"));
          try {
            for (let d = s.parts ? null : yield api("songs/".concat(s.id, "/parts"), "POST", {}); d && !d.ready; d = yield api("songs/".concat(s.id, "/parts"))) {
              if (gone()) return;
              if (d.stage === "failed") throw new Error(message(d.error));
              if (!d.stage) throw new Error(t("Something went wrong."));
              busy([d.stage === "queued" ? t("Waiting for its turn") : d.stage === "notes" ? t("Writing down the notes") : t("Taking the instruments apart"), d.setup ? t("the first time also downloads AI models, about 1.1 GB") : d.left && d.stage !== "queued" ? remaining(d.left) : ""].filter(Boolean).join(" · "));
              yield new Promise((r) => setTimeout(r, 1e3));
            }
            if (gone()) return;
            s.parts = true;
            if (use.learning && !s.notes) {
              busy(t("Loading the song…"));
              s.notes = yield api("songs/".concat(s.id, "/notes"));
            }
            if (gone()) return;
            notes.set(s.notes);
            if (s.apart) return speed === s.speed ? busy() : void 0;
            apart = true;
            change(0);
          } catch (e) {
            if (!gone()) busy(e.message);
          }
        });
      }
      function used() {
        const learn = use.learning;
        stage.dataset.use = use.mode;
        $("#doing").textContent = use.summary;
        for (const id of ["backs", "styles", "crowds", "surprise", "skip", "fix"]) $("#" + id).hidden = learn;
        $("#practice").hidden = $("#notes").hidden = !learn;
        if (!learn) {
          loop = null;
          showLoop();
        }
        showKit();
        mixer();
        words2.refresh();
        if (!song) return;
        setStage(now());
        share();
        wake();
        if (!learn && speed !== 100) {
          speed = 100;
          showSpeed();
          change(0);
        }
        suit();
      }
      function showSpeed() {
        $("#speed output").textContent = speed + " %";
      }
      function setSpeed(v) {
        if (!song || !buffers || !use.learning) return;
        speed = clamp3(v, 50, 100);
        showSpeed();
        busy(t("Changing the speed…"));
        change(300);
      }
      function showLoop() {
        $("#loop").textContent = !loop ? t("Repeat from here") : loop.to ? "".concat(t("Stop repeating"), " ").concat(clock(loop.from), "–").concat(clock(loop.to)) : t("Repeat until here");
        $("#loop").setAttribute("aria-pressed", !!(loop == null ? void 0 : loop.to));
      }
      function setLoop() {
        if (!song || !buffers || !use.learning) return;
        const at = now();
        if (!loop) loop = { from: at };
        else if (loop.to) loop = null;
        else if (at < loop.from) loop = { from: at, to: loop.from };
        else loop.to = Math.max(at, loop.from + 1);
        showLoop();
        if (loop == null ? void 0 : loop.to) play(loop.from);
      }
      $("#speed").onclick = (e) => e.target.value && e.target.tagName === "BUTTON" && setSpeed(speed + +e.target.value);
      $("#loop").onclick = setLoop;
      function showKit() {
        const drums = use.learning && use.lesson === "drums";
        $("#kit").hidden = !drums;
        $("#kit").setAttribute("aria-pressed", kit.on);
        $("#arranging").hidden = !drums || !kit.on;
        if ($("#arranging").hidden) kit.arrange(false);
      }
      $("#kit").onclick = () => {
        kit.on = !kit.on;
        kit.keep();
        showKit();
      };
      $("#arranging").onclick = () => {
        if (playing) pause();
        kit.arrange(!kit.arranging);
      };
      $("#key").onclick = (e) => e.target.value && e.target.tagName === "BUTTON" && setKey(key + +e.target.value);
      function pause() {
        position = now();
        playing = false;
        turn++;
        halt();
        video.pause();
        icon();
        wake();
        share();
      }
      function seek(t2) {
        t2 = clamp3(t2, 0, song.duration);
        if (playing) play(t2);
        else {
          position = t2;
          if (song.video) video.currentTime = Math.max(0, t2 - picture.late);
          share();
        }
      }
      var icon = () => {
        $("#play").innerHTML = '<svg viewBox="0 0 24 24"><path d="'.concat(playing ? "M6 4h4v16H6zM14 4h4v16h-4z" : "M7 4v16l13-8z", '"/></svg>');
      };
      var shared = new SharedClock();
      var screenId = Math.random().toString(36).slice(2);
      var mine = false;
      var elsewhere = 0;
      var ready = shared.ask();
      function share(claim) {
        return __async(this, null, function* () {
          yield ready;
          if (claim) mine = true;
          if (!mine || playing && startedAt === null || song && !buffers) return;
          const ms = performance.now(), at = playing ? (heard.heard(ms) - startedAt) * rate : position, on = stage.dataset;
          api("show", "PUT", { id: song && buffers && !use.learning ? song.id : null, screen: screenId, playing, position: Math.max(0, at), at: shared.at(ms) - Math.min(0, at), nudge, back: on.back, style: on.style, music: +$("#music").value, voice: +$("#voice").value, key, singers }).catch(() => {
          });
        });
      }
      setInterval(() => {
        if (song) share();
      }, 4e3);
      setInterval(() => shared.ask(2), 3e4);
      addEventListener("pagehide", () => {
        if (mine) fetch("/api/show", { method: "PUT", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: null, screen: screenId }) });
      });
      var nextUp = [];
      var ahead = null;
      function download(url, progress2) {
        return __async(this, null, function* () {
          const r = yield fetch(url);
          if (!r.ok) throw new Error(t("The audio of this song is missing. Remove it and add it again."));
          const total = +r.headers.get("Content-Length"), data = new Uint8Array(total), reader = r.body.getReader();
          for (let n = 0; ; ) {
            const { done, value } = yield reader.read();
            if (done) return data.buffer;
            data.set(value, n);
            n += value.length;
            progress2(n, total);
          }
        });
      }
      function sounds(id, key2 = 0, apart2 = false, speed2 = 100) {
        const names = apart2 ? ["rest", "vocals", "drums", "guitar"] : ["instrumental", "vocals"], other = "_".concat(key2 < 0 ? "-" : "+").concat(Math.abs(key2)).concat(speed2 === 100 ? "" : "@" + speed2, ".flac");
        const get = { id, key: key2, apart: apart2, parts: {}, tell: () => {
        } }, end = (n) => key2 || speed2 !== 100 || n === "rest" ? other : ".flac";
        get.files = Promise.all(names.map((n) => download("/media/".concat(id, "/").concat(n).concat(encodeURIComponent(end(n))), (now2, all) => {
          get.parts[n] = [now2, all];
          get.tell();
        })));
        get.files.catch(() => {
        });
        return get;
      }
      var decoded = (get) => {
        var _a;
        return (_a = get.ready) != null ? _a : get.ready = get.files.then((files) => __async(null, null, function* () {
          const [instrumental, vocals, drums, guitar] = yield Promise.all(files.map((f) => ctx.decodeAudioData(f)));
          return { instrumental, vocals, drums, guitar };
        }));
      };
      function loading(text, part) {
        $("#loading").hidden = text === null;
        $("#loading span").textContent = text;
        const bar = $("#loading progress");
        bar.hidden = part === null;
        if (part === void 0) bar.removeAttribute("value");
        else if (part !== null) bar.value = part;
      }
      function fetchAhead() {
        const s = nextUp.find((s2) => s2.ready);
        const single = use.apart && !!(s == null ? void 0 : s.parts);
        if (!ctx || !s || !song || s.id === song.id || use.learning || (ahead == null ? void 0 : ahead.id) === s.id && ahead.key === s.key && ahead.apart === single) return;
        const get = ahead = sounds(s.id, s.key, single);
        if (document.documentElement.classList.contains("old")) return;
        decoded(get).catch(() => {
          if (ahead === get) ahead = null;
        });
      }
      var openId = 0;
      var taken = null;
      function open(id) {
        return __async(this, null, function* () {
          var _a;
          const me = ++openId, begun = performance.now();
          close(true);
          clearTimeout(timer);
          $("#home").hidden = true;
          stage.hidden = false;
          $("#now").textContent = "";
          loading(t("Loading the song…"));
          $("#big-play").hidden = true;
          try {
            const s = yield api("songs/" + id);
            if (me !== openId) return;
            song = s;
            position = 0;
            insists = false;
            setStage(0);
            key = (taken == null ? void 0 : taken.id) === id ? taken.key : s.key;
            singers = (taken == null ? void 0 : taken.id) === id ? taken.singers : [];
            speed = 100;
            apart = use.apart && s.parts;
            Object.assign(song, { key, speed, apart });
            taken = null;
            loop = null;
            showLoop();
            showKey();
            showSpeed();
            busy();
            mixer();
            cheers = { good: 0, bad: 0 };
            picture.late = s.late || 0;
            document.title = [s.artist, s.track].filter(Boolean).join(" – ");
            $("#now").textContent = [people(singers), document.title].filter(Boolean).join(": ");
            $("#seek").max = s.duration;
            setNudge(+load("nudge." + id, 0));
            if (s.video) video.src = "/media/".concat(id, "/").concat(light(s));
            else video.removeAttribute("src");
            audio();
            if (key) loading(t("Changing the key…"));
            const get = (ahead == null ? void 0 : ahead.id) === id && ahead.key === key && ahead.apart === apart ? ahead : sounds(id, key, apart);
            ahead = null;
            (get.tell = () => {
              const p = Object.values(get.parts);
              if (me !== openId || p.length < 2) return;
              const [n, all] = p.reduce(([a, b], [c, d]) => [a + c, b + d]), left = (performance.now() - begun) / 1e3 * (all / n - 1);
              if (n === all) loading(t("Almost there…"));
              else loading(t("Loading the song: {0} of {1} MB", Math.round(n / 1e6), Math.round(all / 1e6)) + (left > 2 ? " · " + t("{0} s left", Math.round(left)) : ""), n / all);
            })();
            const sound2 = yield decoded(get).catch(() => me === openId && decoded(sounds(id, s.key, s.apart)));
            if (me !== openId) return;
            buffers = sound2;
            words2.set(song.lyrics);
            ears.times = s.beats || [];
            loading(null, null);
            $("#big-play").hidden = false;
            icon();
            wake();
            tick();
            suit();
            if (use.learning) return;
            if (!s.lyrics.lines.length) $("#fix").click();
            else if (ctx.state === "running" || ((_a = navigator.userActivation) == null ? void 0 : _a.hasBeenActive)) play(0);
            if (performance.now() > elsewhere) share(true);
          } catch (e) {
            if (me === openId) loading(e.message, null);
          }
        });
      }
      function close(another) {
        cancelAnimationFrame(frame);
        if (playing) pause();
        if (!$("#synctest").hidden) check(false);
        if (taps.on) taps.stop();
        rest(false);
        clearTimeout(keyTimer);
        keyTurn++;
        suits++;
        notes.set(null);
        loop = null;
        busy();
        halt();
        playing = false;
        turn++;
        song = buffers = null;
        video.removeAttribute("src");
        video.load();
        if (!another) share();
        stage.classList.remove("over");
        $("#finale").hidden = true;
        $("#panel").hidden = true;
        $("#look").setAttribute("aria-expanded", false);
        words2.clear();
      }
      function route() {
        const id = location.hash.slice(1);
        if (/^[\w-]{11}$/.test(id)) open(id);
        else {
          openId++;
          close();
          stage.hidden = true;
          $("#home").hidden = false;
          document.title = "Karaoke Anything";
          leaveFull();
          refresh();
        }
      }
      function tick() {
        if (!song || !buffers) return;
        frame = requestAnimationFrame(tick);
        if (playing) heard.sample();
        const t2 = now(performance.now() + 12);
        words2.draw(t2 - nudge, stage.dataset.style);
        if (setStage(t2)) share();
        if (use.learning) notes.draw(t2, use.lesson, song.key, loop);
        else perform(t2);
        if (playing && startedAt !== null && (loop == null ? void 0 : loop.to) && t2 >= loop.to) play(loop.from);
        if (document.activeElement !== $("#seek") || !dragging) $("#seek").value = t2;
        $("#time").textContent = "".concat(clock(t2), " / ").concat(clock(song.duration));
        if (!usesVideo()) {
          if (!video.paused) video.pause();
        } else if (playing && startedAt !== null && t2 > position + 0.5 && t2 < video.duration - 0.5) picture.follow();
      }
      var lastFrame = 0;
      var cheered = -1;
      function perform(t2) {
        var _a, _b;
        const at = performance.now() / 1e3, dt = Math.min(0.1, at - lastFrame);
        lastFrame = at;
        const k = Math.min(1, 1600 / stage.clientWidth);
        for (const c of [scene, party.canvas]) {
          const w = Math.round(c.clientWidth * k), h = Math.round(c.clientHeight * k);
          if (c.width !== w || c.height !== h) {
            c.width = w;
            c.height = h;
          }
        }
        const m = ears.listen(t2, dt), i = words2.line;
        if (i >= 0) m.line = i;
        if (playing && i > 0 && words2.up[i].count && t2 - nudge > song.lyrics.lines[i].start && cheered !== i) {
          cheered = i;
          if (crowd()) party.confetti(90);
        }
        if (scene.width) (_b = (_a = SCENES)[stage.dataset.back]) == null ? void 0 : _b.call(_a, pen2d, scene.width, scene.height, at, dt, m);
        party.frame(at, dt, m, crowd());
      }
      var crowd = () => stage.dataset.crowd === "on";
      var VERDICTS = [
        "The neighbours have noticed.",
        "Somewhere, a dog is howling along.",
        "The shower wants its star back.",
        "Glass count: three broken. Respect.",
        "Your agent called. Then hung up. Then called again.",
        "The cats give you five out of five fish.",
        "That high note is now a protected landmark.",
        "Technically, that was singing.",
        "The microphone has asked for a day off.",
        "Louder than the original. That counts."
      ];
      var cheers = { good: 0, bad: 0 };
      var loudest = 0;
      var roar = () => Math.min(1, Math.log2(1 + cheers.good) / 7);
      function judge() {
        const { good, bad } = cheers;
        $("#applause").hidden = !good && !bad;
        if (!good && !bad) return;
        $("#applause b").textContent = (good ? "👏 " + good : "") + (bad ? "  🍅 " + bad : "");
        $("#applause progress").value = roar();
        $("#verdict").textContent = bad > good ? t("Fresh tomatoes. Somebody is making pasta tonight.") : good > loudest && loudest ? t("The loudest applause tonight!") : good > 60 ? t("The roof is gone. Nobody misses it.") : good > 25 ? t("They want an encore.") : good > 8 ? t("The crowd is on your side.") : t("Polite applause. Your mother clapped twice.");
      }
      function finish() {
        return __async(this, null, function* () {
          if (taps.on) return taps.save();
          if (use.learning) {
            if (loop == null ? void 0 : loop.to) return play(loop.from);
            pause();
            position = 0;
            $("#big-play").hidden = false;
            return;
          }
          const { id } = song;
          pause();
          position = 0;
          api("songs/".concat(id, "/sung"), "POST", {}).catch(() => {
          });
          $("#finale h2").textContent = singers.length ? t("What a performance, {0}!", people(singers)) : t("What a performance!");
          $("#verdict").textContent = t(VERDICTS[Math.floor(Math.random() * VERDICTS.length)]);
          $("#finale").hidden = false;
          $("#panel").hidden = true;
          $("#look").setAttribute("aria-expanded", false);
          stage.classList.add("over");
          judge();
          for (let i = 0; i < 3; i++) setTimeout(() => party.confetti(200), i * 500);
          ["👏", "🎉", "🎤", "❤️", "🔥", "👏", "🎉"].forEach((e, i) => setTimeout(() => party.emoji(e), i * 180));
          rest(true);
          guests();
        });
      }
      var BREAK2 = 20;
      var resting = null;
      function rest(on) {
        if (resting) {
          clearInterval(resting.timer);
          loudest = Math.max(loudest, cheers.good);
        }
        resting = on ? { left: BREAK2, timer: setInterval(() => {
          if (resting.left !== null && nextUp.some((s) => s.ready) && --resting.left <= 0) return skip();
          count();
        }, 1e3) } : null;
        if (on) count();
      }
      function count() {
        if (!resting) return;
        const s = nextUp.find((s2) => s2.ready), first2 = s || nextUp[0];
        $("#upnext").hidden = !first2;
        $("#wait").hidden = !s || resting.left === null;
        $("#next").textContent = s ? t("Start now") : t("Songbook");
        if (!first2) return;
        $("#upnext strong").textContent = people(first2.singers) || name(first2);
        $("#upnext span").textContent = [people(first2.singers) && name(first2), !s ? t("still being prepared") : resting.left === null ? "" : t("starts in {0} s", resting.left)].filter(Boolean).join(" · ");
      }
      $("#wait").onclick = () => {
        resting.left = null;
        count();
      };
      $("#again").onclick = () => {
        rest(false);
        cheers = { good: 0, bad: 0 };
        play(0);
      };
      function skip() {
        return __async(this, null, function* () {
          rest(false);
          const next = yield api("next/take", "POST", {}).catch(() => ({}));
          taken = next.id ? next : null;
          if (next.id && use.learning) use.set({ mode: "perform" });
          if (next.id && next.id === location.hash.slice(1)) open(next.id);
          else location.hash = next.id || "";
        });
      }
      $("#next").onclick = $("#skip").onclick = skip;
      function guests() {
        return __async(this, null, function* () {
          const p = yield api("party").catch(() => null);
          if (!p) return;
          $("#join").hidden = !p.url;
          $("#network input").checked = !!p.address;
          $("#network div").hidden = !p.address;
          $("#address").textContent = ($("#address").href = p.address || "").replace(/^http:\/\/|\/$/g, "");
          if (p.url && !$("#qr").dataset.host) {
            $("#qr").innerHTML = p.qr;
            $("#join-url").textContent = $("#join-url").href = p.url;
          }
          const first2 = p.next.find((s) => s.ready), line = first2 ? t("Next: {0}", entry(first2)) : "";
          if (p.next.length > nextUp.length && !stage.hidden) wake();
          nextUp = p.next;
          fetchAhead();
          count();
          $("#then").textContent = line;
          $("#skip").title = line || t("Songbook");
          $("#queue").hidden = !p.next.length;
          $("#queue ol").replaceChildren(...p.next.map((s, i) => el3(
            "li",
            {},
            el3(
              "div",
              {},
              el3("strong", { textContent: name(s) }),
              el3("small", { textContent: [people(s.singers), s.votes ? "👍 " + s.votes : "", s.ready ? "" : t("still being prepared")].filter(Boolean).join(" · ") })
            ),
            i ? iconButton("top", t("Move to the top"), () => api("next/".concat(s.id, "/first"), "POST", {}).catch(sorry)) : el3("span"),
            iconButton("remove", t("Remove"), () => api("next/" + s.id, "DELETE").catch(sorry))
          )));
          $("#start").hidden = !first2;
          if (stage.hidden) book.show();
        });
      }
      $("#start").onclick = () => {
        audio();
        ctx.resume();
        skip();
      };
      if (["localhost", "127.0.0.1", "[::1]"].includes(location.hostname)) $("#host-code").hidden = $("#network").hidden = false;
      $("#network input").onchange = (e) => api("network", "PUT", { lan: e.target.checked }).then(guests, (err) => {
        e.target.checked = !e.target.checked;
        sorry(err);
      });
      $("#host-code").onclick = () => __async(null, null, function* () {
        const box2 = $("#qr"), on = !box2.dataset.host;
        if (on) {
          const h = yield api("host").catch(sorry);
          if (!(h == null ? void 0 : h.url)) return;
          box2.dataset.host = 1;
          box2.innerHTML = h.qr;
          $("#join-url").textContent = t("Only for the host's phone");
          $("#join-url").removeAttribute("href");
        } else {
          delete box2.dataset.host;
          guests();
        }
        $("#host-code").textContent = on ? t("Show the guests' code again") : t("Remote control for me");
      });
      var slide = (id, v) => {
        const e = $("#" + id);
        e.value = clamp3(v, 0, 1);
        e.oninput({ target: e });
        share();
      };
      var COMMANDS = {
        toggle: () => !buffers || resting && nextUp.some((s) => s.ready) ? skip() : toggle(),
        skip,
        again: () => $("#finale").hidden ? seek(0) : $("#again").onclick(),
        music: (v) => slide("music", v),
        voice: (v) => slide("voice", v),
        key: (v) => setKey(key + v),
        back: () => pressNext("#backs"),
        style: () => pressNext("#styles")
      };
      var host = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
      var news = new EventSource("/api/events");
      news.onmessage = (e) => {
        var _a;
        const d = JSON.parse(e.data);
        if (d.type === "react" && !stage.hidden) {
          party.emoji(d.emoji);
          cheers[d.emoji === "🍅" ? "bad" : "good"]++;
          if (resting) judge();
        }
        if (d.type === "control" && (d.screen ? d.screen === screenId : host) && !taps.on) {
          (_a = COMMANDS[d.do]) == null ? void 0 : _a.call(COMMANDS, d.value);
          wake();
        }
        if (d.type === "show" && d.screen !== screenId) {
          if (d.playing) mine = false;
          elsewhere = d.id && d.playing ? performance.now() + 15e3 : 0;
        }
        if (d.type === "next") guests();
        if (d.type === "songs" && stage.hidden) refresh();
      };
      news.onopen = guests;
      var idle;
      var dragging = false;
      function wake() {
        stage.classList.remove("idle");
        clearTimeout(idle);
        if (playing && $("#panel").hidden && !use.learning) idle = setTimeout(() => stage.classList.add("idle"), 2600);
      }
      function choose(group, key2, fallback) {
        const set = (v) => {
          if (key2 === "back") {
            insists = !!(song == null ? void 0 : song.video) && filmed(v) && (insists || filmed(wished) && !filmed(stage.dataset.back));
            wished = v;
            setStage(song ? now() : 0);
          } else stage.dataset[key2] = v;
          save(key2, v);
          words2.refresh();
          if (song) share();
          for (const b of document.querySelectorAll(group + " button")) b.setAttribute("aria-pressed", b.value === v);
        };
        $(group).onclick = (e) => e.target.value && set(e.target.value);
        set(load(key2, fallback));
      }
      function setNudge(v) {
        nudge = Math.round(v * 10) / 10;
        $("#nudge output").textContent = "".concat(nudge > 0 ? "+" : "").concat(nudge.toLocaleString(lang, { minimumFractionDigits: 1 }), " s");
        if (song) {
          save("nudge." + song.id, nudge);
          share();
        }
      }
      function setDelay(v) {
        v = clamp3(Math.round(v * 100) / 100, -0.3, 1);
        if (heard) heard.extra = v;
        $("#delay output").textContent = $("#synctest output").textContent = "".concat(Math.round(v * 1e3), " ms");
        save("delay", v);
      }
      var testing;
      function check(on) {
        $("#synctest").hidden = !on;
        stage.classList.toggle("over", on);
        cancelAnimationFrame(testing);
        if (!on) return;
        if (playing) pause();
        audio();
        ctx.resume();
        $("#panel").hidden = true;
        $("#look").setAttribute("aria-expanded", false);
        wake();
        let next = Math.ceil(ctx.currentTime + 0.2);
        const [dot] = $("#court").children;
        const run = () => {
          testing = requestAnimationFrame(run);
          heard.sample();
          for (; next < ctx.currentTime + 0.5; next++) {
            const o = ctx.createOscillator(), g = ctx.createGain();
            o.frequency.value = 1200;
            o.connect(g).connect(ctx.destination);
            g.gain.setValueAtTime(0.35, next);
            g.gain.exponentialRampToValueAtTime(1e-3, next + 0.06);
            o.start(next);
            o.stop(next + 0.07);
          }
          const u = (heard.heard(performance.now() + 12) % 1 + 1) % 1;
          dot.style.transform = "translateY(".concat(-3 * u * (1 - u) * $("#court").clientHeight, "px)");
          $("#court").classList.toggle("hit", u < 0.09);
        };
        run();
      }
      $("#check").onclick = () => check(true);
      $("#checked").onclick = () => check(false);
      $("#synctest").onclick = $("#delay").onclick = (e) => e.target.value && e.target.tagName === "BUTTON" && setDelay(+load("delay", 0) + +e.target.value);
      for (const id of ["music", "voice", "drums", "guitar"]) $("#" + id).oninput = (e) => {
        save(memory(id), e.target.value);
        levels();
      };
      choose("#styles", "style", "fill");
      choose("#backs", "back", "video");
      choose("#crowds", "crowd", "on");
      used();
      $("#look").onclick = () => {
        const p = $("#panel");
        p.hidden = !p.hidden;
        $("#look").setAttribute("aria-expanded", !p.hidden);
        wake();
      };
      $("#doing").onclick = () => {
        $("#look").click();
        $("#panel").scrollTop = 0;
      };
      var pressNext = (group, random2) => {
        const all = [...document.querySelectorAll(group + " button")], i = all.findIndex((b) => b.ariaPressed === "true");
        all[(i + (random2 ? 1 + Math.floor(Math.random() * (all.length - 1)) : 1)) % all.length].click();
      };
      var surprise = () => {
        pressNext("#backs", true);
        pressNext("#styles", true);
        if (crowd()) party.confetti(60);
      };
      $("#surprise").onclick = surprise;
      $("#nudge").onclick = (e) => e.target.value && e.target.tagName === "BUTTON" && setNudge(nudge + +e.target.value);
      var toggle = () => playing ? pause() : play();
      $("#play").onclick = $("#big-play").onclick = toggle;
      $("#seek").oninput = (e) => {
        dragging = true;
        if (!playing) seek(+e.target.value);
      };
      $("#seek").onchange = (e) => {
        dragging = false;
        seek(+e.target.value);
      };
      $("#back").onclick = () => {
        location.hash = "";
      };
      var upright = matchMedia("(orientation: portrait)");
      var touch = matchMedia("(pointer: coarse)");
      function leaveFull() {
        stage.classList.remove("turned");
        words2.refresh();
        if (document.fullscreenElement) document.exitFullscreen();
      }
      function full() {
        return __async(this, null, function* () {
          if (document.fullscreenElement || stage.classList.contains("turned") && upright.matches) return leaveFull();
          try {
            yield stage.requestFullscreen({ navigationUI: "hide" });
          } catch (e) {
          }
          if (!touch.matches) return;
          try {
            yield screen.orientation.lock("landscape");
          } catch (e) {
            stage.classList.add("turned");
            words2.refresh();
          }
        });
      }
      $("#full").onclick = full;
      document.addEventListener("fullscreenchange", () => {
        if (!document.fullscreenElement) leaveFull();
      });
      var canFill = () => {
        $("#full").hidden = !stage.requestFullscreen && !(touch.matches && upright.matches);
      };
      upright.onchange = canFill;
      canFill();
      stage.onpointermove = (e) => e.pointerType === "mouse" && wake();
      var wasIdle = false;
      stage.addEventListener("pointerdown", () => {
        wasIdle = stage.classList.contains("idle");
        wake();
      }, true);
      $("#lyrics").onclick = $("#scrim").onclick = scene.onclick = (e) => {
        if (!$("#panel").hidden) $("#look").click();
        else if (e.pointerType !== "touch") buffers && toggle();
        else if (!wasIdle && playing) {
          clearTimeout(idle);
          stage.classList.add("idle");
        }
      };
      new ResizeObserver(() => {
        words2.refresh();
        const small = stage.clientWidth < 900 || stage.clientHeight < 480;
        stage.classList.toggle("small", small);
        if (small && $("#mix").parentNode !== $("#panel")) $("#panel").append($("#mix"), $("#surprise"), $("#fix"));
        $("#doing").hidden = small;
        if (!small && $("#mix").parentNode === $("#panel")) {
          $("#time").after($("#mix"));
          $("#look").before($("#surprise"));
          $(".top").append($("#fix"));
        }
      }).observe(stage);
      new ResizeObserver(([e]) => stage.style.setProperty("--bar", e.target.offsetHeight + 8 + "px")).observe($(".bottom"));
      document.fonts.ready.then(() => words2.refresh());
      addEventListener("keydown", (e) => {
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
        else if (use.learning) {
          if (e.key === "r") setLoop();
          else if (e.key === ",") setSpeed(speed - 10);
          else if (e.key === ".") setSpeed(speed + 10);
          else return;
        } else if (e.key === "s") pressNext("#backs");
        else if (e.key === "l") pressNext("#styles");
        else if (e.key === "x") surprise();
        else if (e.key === "c") party.confetti();
        else if (e.key === "n") skip();
        else return;
        e.preventDefault();
        wake();
      });
      var taps = new Taps($("#tapping"), {
        time: () => now() - nudge,
        start: (at) => {
          $("#panel").hidden = true;
          play(Math.max(0, at + nudge));
          stage.classList.add("over");
        },
        end: () => {
          stage.classList.remove("over");
          if (playing) pause();
        },
        save: (lines) => __async(null, null, function* () {
          song.lyrics = yield api("songs/".concat(song.id, "/lyrics"), "PUT", { lines, tapped: true });
          words2.set(song.lyrics);
        })
      });
      var DOUBT = -5;
      function tapFrom(i) {
        editor.close();
        taps.begin(song.lyrics.lines, i);
      }
      $("#tap-all").onclick = () => tapFrom(0);
      var editor = $("#editor");
      var picked = null;
      function search() {
        return __async(this, null, function* () {
          $("#found").replaceChildren(el3("li", { textContent: t("Searching…") }));
          try {
            const list = yield api("songs/".concat(song.id, "/candidates?") + new URLSearchParams({ artist: $("#f-artist").value, track: $("#f-track").value }));
            $("#found").replaceChildren(...list.map((c) => el3("li", {}, el3("button", {
              type: "button",
              onclick: () => {
                $("#text").value = c.text;
                picked = c;
              }
            }, el3("span", { textContent: "".concat(c.artist, " – ").concat(c.track) }), el3("em", { textContent: t("{0}% match", Math.round(c.similarity * 100)) })))));
            if (!list.length) $("#found").replaceChildren(el3("li", { textContent: t("Nothing found. Try another spelling, or paste the lyrics below.") }));
          } catch (e) {
            $("#found").replaceChildren(el3("li", { textContent: e.message }));
          }
        });
      }
      $("#fix").onclick = () => {
        if (!buffers) return;
        if (playing) pause();
        const s = song.lyrics.source;
        $("#source").textContent = [{ lrclib: t("Current lyrics: {0} – {1}, from LRCLIB.", s.artist, s.track), transcribed: t("No published lyrics were found, so these were written down by ear and may contain mistakes."), user: t("These are the lyrics you chose."), none: t("No lyrics were found for this song. Search for them here or paste them below.") }[s.kind], s.mended && t("Where this recording differs from them, they were corrected by ear.")].filter(Boolean).join(" ");
        $("#f-artist").value = song.artist || "";
        $("#f-track").value = song.track || "";
        $("#text").value = song.lyrics.lines.map((l) => l.text).join("\n");
        $("#edit-error").textContent = "";
        picked = null;
        const doubts = song.lyrics.lines.map((l, i) => [l, i]).filter(([l]) => l.score < DOUBT && !l.by_hand);
        $("#doubts").hidden = !doubts.length;
        $("#tap-all").hidden = !song.lyrics.lines.length;
        $("#doubts ul").replaceChildren(...doubts.map(([l, i]) => el3("li", {}, el3("button", { type: "button", onclick: () => tapFrom(i) }, el3("time", { textContent: clock(l.start) }), el3("span", { textContent: l.text })))));
        $("#found").replaceChildren();
        editor.showModal();
        if ($("#online input").checked) search();
      };
      $("#find").onsubmit = (e) => {
        e.preventDefault();
        search();
      };
      $("#cancel").onclick = () => editor.close();
      $("#save").onclick = () => __async(null, null, function* () {
        const b = $("#save"), text = $("#text").value;
        b.disabled = true;
        b.textContent = t("Timing the words…");
        $("#edit-error").textContent = "";
        try {
          song.lyrics = yield api("songs/".concat(song.id, "/lyrics"), "PUT", picked && picked.text === text ? { lines: picked.lines } : { text });
          words2.set(song.lyrics);
          editor.close();
        } catch (e) {
          $("#edit-error").textContent = e.message;
        }
        b.disabled = false;
        b.textContent = t("Save and re-time");
      });
      addEventListener("hashchange", route);
      route();
    }
  });

  // tools/old/shims.js
  var add = (on, name2, value) => {
    if (on && !(name2 in on)) Object.defineProperty(on, name2, { value, writable: true, configurable: true });
  };
  add(Element.prototype, "replaceChildren", function(...nodes) {
    while (this.lastChild) this.removeChild(this.lastChild);
    this.append(...nodes);
  });
  for (const [prop, attr] of [["ariaLabel", "aria-label"], ["ariaPressed", "aria-pressed"]])
    if (!(prop in Element.prototype)) Object.defineProperty(Element.prototype, prop, { get() {
      return this.getAttribute(attr);
    }, set(v) {
      this.setAttribute(attr, v);
    }, configurable: true });
  add(Object, "entries", (o) => Object.keys(o).map((k) => [k, o[k]]));
  add(Object, "values", (o) => Object.keys(o).map((k) => o[k]));
  add(String.prototype, "padStart", function(n, c = " ") {
    return c.repeat(Math.max(0, n - this.length)) + this;
  });
  var node = (x) => x instanceof Node ? x : document.createTextNode(x);
  for (const P of [Element.prototype, DocumentFragment.prototype]) add(P, "append", function(...nodes) {
    for (const x of nodes) this.appendChild(node(x));
  });
  add(Element.prototype, "after", function(...nodes) {
    for (const x of nodes.reverse()) this.parentNode.insertBefore(node(x), this.nextSibling);
  });
  var pen = CanvasRenderingContext2D.prototype;
  add(pen, "roundRect", function(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    this.moveTo(x + r, y);
    this.arcTo(x + w, y, x + w, y + h, r);
    this.arcTo(x + w, y + h, x, y + h, r);
    this.arcTo(x, y + h, x, y, r);
    this.arcTo(x, y, x + w, y, r);
    this.closePath();
  });
  var OWN = { en: "English", zh: "中文", hi: "हिन्दी", es: "español", ar: "العربية", fr: "français", de: "Deutsch", it: "italiano", pt: "português", nl: "Nederlands", pl: "polski", ru: "русский", uk: "українська", tr: "Türkçe", ja: "日本語", ko: "한국어", sv: "svenska", da: "dansk", no: "norsk", fi: "suomi", cs: "čeština", el: "Ελληνικά", he: "עברית", la: "Latina" };
  add(Intl, "DisplayNames", class {
    of(code) {
      return OWN[code] || code.toUpperCase();
    }
  });
  add(Intl, "ListFormat", class {
    format(list) {
      return list.length < 2 ? list.join("") : list.slice(0, -1).join(", ") + " & " + list[list.length - 1];
    }
  });
  add(Intl, "Segmenter", class {
    segment(text) {
      const parts = [];
      let index = 0, joined = false;
      for (const c of text) {
        const last = parts[parts.length - 1];
        if (last && (joined || /[\u0300-\u036f\u0900-\u0903\u093a-\u094f\u0951-\u0957\u0962\u0963\u064b-\u065f\u0670\u200d\ufe0f\u3099\u309a]/.test(c) || /^\ud83c[\udffb-\udfff]$/.test(c))) last.segment += c;
        else parts.push({ segment: c, index });
        joined = c === "‍" || c === "्";
        index += c.length;
      }
      return parts;
    }
  });
  if (!Element.prototype.requestFullscreen && Element.prototype.webkitRequestFullscreen) {
    Element.prototype.requestFullscreen = function() {
      this.webkitRequestFullscreen();
      return Promise.resolve();
    };
    Object.defineProperty(document, "fullscreenElement", { get: () => document.webkitFullscreenElement });
    document.exitFullscreen = () => document.webkitExitFullscreen();
    document.addEventListener("webkitfullscreenchange", () => document.dispatchEvent(new Event("fullscreenchange")));
  }
  if (!window.AudioContext) window.AudioContext = window.webkitAudioContext;
  add(window, "ResizeObserver", class {
    constructor(tell) {
      this.tell = tell;
    }
    observe(target) {
      let was;
      setInterval(() => {
        const now = target.offsetWidth + "x" + target.offsetHeight;
        if (now !== was) {
          was = now;
          this.tell([{ target }]);
        }
      }, 250);
    }
  });
  var box = document.createElement("div");
  var two = [0, 1].map(() => box.appendChild(document.createElement("i")));
  box.style.cssText = "display:flex;flex-direction:column;row-gap:1px;position:absolute";
  document.body.appendChild(box);
  if (box.scrollHeight !== 1) document.documentElement.classList.add("nogap");
  box.remove();

  // <stdin>
  var import_app = __toESM(require_app());
})();
