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

  // static/songbook.js
  function card(s, href, time, ...buttons) {
    const title = name(s);
    return el2(
      "li",
      {},
      el2("div", { className: "pic" }, cover(s), el2("time", { textContent: time })),
      el2("div", { className: "what" }, el2("strong", { title }, href ? el2("a", { href, textContent: title }) : title), el2("small", { textContent: s.artist || "" })),
      ...buttons
    );
  }
  function singer(input) {
    input.value = read("singer", "");
    input.maxLength = 24;
    input.onchange = () => write("singer", input.value.trim());
    return () => input.value.trim();
  }
  var el2, name, cover, people, clock, read, write, abc, ORDERS, Songbook;
  var init_songbook = __esm({
    "static/songbook.js"() {
      init_i18n();
      el2 = (tag, props = {}, ...kids) => {
        const e = Object.assign(document.createElement(tag), props);
        e.append(...kids);
        return e;
      };
      name = (s) => s.track || s.title;
      cover = (s) => s.cover ? el2("img", { src: "/media/".concat(s.id, "/cover.jpg"), alt: "", loading: "lazy" }) : el2("i", { className: "nocover", textContent: "♪" });
      people = (singers) => (singers == null ? void 0 : singers.length) ? new Intl.ListFormat(lang, { type: "conjunction" }).format(singers) : "";
      clock = (s) => "".concat(Math.floor(s / 60), ":").concat(String(Math.floor(s % 60)).padStart(2, "0"));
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
          this.find = el2("input", { type: "search", autocomplete: "off", placeholder: t("Find a song"), ariaLabel: t("Find a song"), oninput: () => this.show() });
          this.order = el2("select", { ariaLabel: t("Sort"), onchange: () => {
            write("order", this.order.value);
            this.show();
          } }, ...Object.entries(ORDERS).map(([value, [text]]) => el2("option", { value, textContent: text() })));
          this.order.value = read("order", "added") in ORDERS ? read("order", "added") : "added";
          this.language = el2("select", { ariaLabel: t("Language"), onchange: () => this.show() });
          this.only = el2("button", { type: "button", className: "star", textContent: "★ " + t("Favourites"), ariaPressed: "false", onclick: () => {
            this.only.ariaPressed = String(this.only.ariaPressed !== "true");
            this.show();
          } });
          this.tools = tools;
          tools.className = "tools";
          tools.append(this.find, el2("div", {}, this.order, this.language, this.only));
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
            this.language.replaceChildren(el2("option", { value: "", textContent: t("All languages") }), ...codes.map((c) => el2("option", { value: c, textContent: names.of(c) })));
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
          const b = el2("button", { type: "button", className: "star", textContent: "★", ariaLabel: t("Favourite: {0}", name(s)), ariaPressed: String(this.stars.has(s.id)) });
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
    history2.unshift(m.voice);
    history2.length = min(history2.length, 40);
    const r = min(W * 0.078, H * 0.125), gap = min(W * 0.19, r * 2.6);
    for (const i of [0, 4, 1, 3, 2]) {
      const c = CATS[i], voice = history2[min(history2.length - 1, floor(c.late / max(dt, 8e-3)))] || 0;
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
  var TAU, sin, cos, max, min, abs, floor, random, hypot, mix, hash, Rhythm, CATS, history2, INKS, SHOUTS, pops, popped, stars, SCENES, PAPER, Party;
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
      CATS = [
        { fur: "#5d6670", light: "#8b959f", x: -2, s: 0.72, late: 0.1, wear: "shades" },
        { fur: "#f3ede0", light: "#ffffff", x: -1.03, s: 0.84, late: 0.05, wear: "bow" },
        { fur: "#f0913a", light: "#ffd9a8", x: 0, s: 1.12, late: 0, wear: "mic" },
        { fur: "#2b2a33", light: "#5b5968", x: 1.03, s: 0.84, late: 0.07, wear: "hat" },
        { fur: "#c98f62", light: "#f1cfae", x: 2, s: 0.72, late: 0.13, wear: "phones" }
      ];
      history2 = [];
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
  var clamp, median, SharedClock, light, Picture;
  var init_sync = __esm({
    "static/sync.js"() {
      clamp = (x, a, b) => Math.min(b, Math.max(a, x));
      median = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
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
  var clamp2, el3, LEAD, HOLD, BREAK, PARTS, Words;
  var init_words = __esm({
    "static/words.js"() {
      clamp2 = (x, a, b) => Math.min(b, Math.max(a, x));
      el3 = (tag, props = {}, ...kids) => {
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
          const d = el3("div", { className: "lyric", lang: this.language });
          l.words.forEach((w, i) => {
            const s = el3("span", { className: "w", textContent: w.t });
            s.dataset.t = w.t;
            s.style.setProperty("--h", (i * 67 + l.n * 40) % 360);
            s.style.setProperty("--r", "".concat((i * 37 + l.n * 11) % 9 - 4, "deg"));
            if (style === "hop") s.replaceChildren(...[...PARTS.segment(w.t)].map((c) => {
              var _a;
              const q = el3("span", { className: "ch", textContent: c.segment });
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

  // static/watch.js
  var SILENT, Watch;
  var init_watch = __esm({
    "static/watch.js"() {
      init_show();
      init_sync();
      init_words();
      SILENT = 15;
      Watch = class {
        /** `stage` holds the same elements as the player's. `changed` is called when another song is on, or none. */
        constructor(stage, api, changed) {
          const $ = (s) => stage.querySelector(s);
          Object.assign(this, { stage, api, changed, video: $("#video"), scene: $("#scene"), show: { id: null }, song: null, open: false, seen: 0, loads: 0 });
          this.words = new Words({ root: $("#lyrics"), box: $("#lines"), ball: $("#ball"), count: $("#count") });
          this.party = new Party($("#party"));
          this.rhythm = new Rhythm();
          this.clock = new SharedClock();
          this.picture = new Picture(this.video, (ms) => this.at(ms), () => this.lighten());
          new ResizeObserver(() => this.words.refresh()).observe(stage);
          document.fonts.ready.then(() => this.words.refresh());
          document.addEventListener("visibilitychange", () => {
            if (!document.hidden) this.catchUp();
          });
          setInterval(() => this.clock.ask(2), 3e4);
        }
        /** The moment of the song that everybody hears at a performance.now(). */
        at(ms = performance.now()) {
          var _a, _b;
          const s = this.show, p = this.running ? s.position + this.clock.at(ms) - s.at : s.position || 0;
          return Math.min(Math.max(0, p), (_b = (_a = this.song) == null ? void 0 : _a.duration) != null ? _b : Infinity);
        }
        get running() {
          return this.show.playing && performance.now() - this.seen < SILENT * 1e3;
        }
        catchUp() {
          return __async(this, null, function* () {
            yield this.clock.ask();
            const s = yield this.api("show").catch(() => null);
            if (s && !(s.id && s.playing && s.now - s.at > SILENT)) this.follow(s);
            else if (s) this.follow({ id: null });
          });
        }
        follow(show) {
          return __async(this, null, function* () {
            const was = this.at(), ran = this.running, other = show.id !== this.show.id;
            this.show = show;
            this.seen = performance.now();
            if (show.back) {
              this.stage.dataset.back = show.back;
              if (this.stage.dataset.style !== show.style) {
                this.stage.dataset.style = show.style;
                this.words.refresh();
              }
            }
            if (other || show.id && !this.song) {
              const me = ++this.loads;
              this.song = null;
              this.words.clear();
              this.video.removeAttribute("src");
              this.video.load();
              if (!show.id) return this.changed(null);
              const song = yield this.api("songs/" + show.id).catch(() => null);
              if (me !== this.loads) return;
              this.song = song;
              if (song) {
                this.words.set(song.lyrics);
                this.rhythm.times = song.beats || [];
                this.picture.late = song.late || 0;
                this.load();
              }
              return this.changed(song);
            }
            if (this.usesVideo && this.open) {
              if (!this.running) {
                this.video.pause();
                if (this.video.readyState) this.video.currentTime = Math.max(0, this.at() - this.picture.late);
              } else if (!ran || Math.abs(this.at() - was) > 0.4) this.picture.join();
            }
          });
        }
        get usesVideo() {
          var _a;
          return ((_a = this.song) == null ? void 0 : _a.video) && ["video", "dim"].includes(this.show.back);
        }
        load() {
          var _a;
          if (this.open && ((_a = this.song) == null ? void 0 : _a.video) && !this.video.getAttribute("src")) {
            this.video.src = "/media/".concat(this.song.id, "/").concat(light(this.song));
            this.video.currentTime = Math.max(0, this.at() - this.picture.late);
          }
        }
        lighten() {
          const s = this.song;
          if (!(s == null ? void 0 : s.small) || this.video.src.endsWith(s.small)) return;
          try {
            localStorage.setItem("karaoke.light", 1);
          } catch (e) {
          }
          this.video.src = "/media/".concat(s.id, "/").concat(s.small);
        }
        start() {
          this.open = true;
          this.last = 0;
          this.load();
          if (this.usesVideo && this.running) this.picture.join();
          this.draw();
        }
        stop() {
          this.open = false;
          cancelAnimationFrame(this.frame);
          this.video.pause();
          this.video.removeAttribute("src");
          this.video.load();
        }
        draw() {
          var _a, _b, _c;
          if (!this.open) return;
          this.frame = requestAnimationFrame(() => this.draw());
          const wall = performance.now() / 1e3, dt = Math.min(0.1, wall - (this.last || wall)), t2 = this.at(performance.now() + 12), on = this.running;
          this.last = wall;
          this.stage.classList.toggle("waiting", !this.song || this.show.playing && !on);
          if (!this.song) return;
          const lyrics = t2 - (this.show.nudge || 0);
          this.words.draw(lyrics, this.stage.dataset.style);
          const box2 = this.party.canvas.getBoundingClientRect(), k = Math.min(1.5, devicePixelRatio), W = Math.round(box2.width * k), H = Math.round(box2.height * k);
          for (const c of [this.scene, this.party.canvas]) if (c.width !== W || c.height !== H) {
            c.width = W;
            c.height = H;
          }
          const line = this.words.line, now = (_a = this.song.lyrics.lines[line]) == null ? void 0 : _a.words.some((w) => lyrics >= w.s && lyrics < w.e);
          const m = this.rhythm.imagine(t2, on ? dt : 0, on && now);
          m.line = Math.max(0, line);
          (_c = (_b = SCENES)[this.show.back]) == null ? void 0 : _c.call(_b, this.scene.getContext("2d"), W, H, wall, dt, m);
          this.party.frame(wall, dt, m, true);
          if (!this.usesVideo) {
            if (!this.video.paused) this.video.pause();
          } else if (on && t2 < this.video.duration - 0.5) this.picture.follow();
          else if (!on && !this.video.paused) this.video.pause();
        }
      };
    }
  });

  // static/remote.js
  var require_remote = __commonJS({
    "static/remote.js"(exports) {
      init_i18n();
      init_jobs();
      init_songbook();
      init_upload();
      init_watch();
      translatePage();
      chooseLanguage(document.querySelector("#speak select"));
      var $ = (s) => document.querySelector(s);
      if (location.hash.startsWith("#host=")) {
        localStorage.setItem("karaoke.host", location.hash.slice(6));
        history.replaceState(null, "", location.pathname);
      }
      var hostKey = localStorage.getItem("karaoke.host");
      function api(_0, _1) {
        return __async(this, arguments, function* (path, body, method = body ? "POST" : "GET") {
          const headers = __spreadValues(__spreadValues({}, body && { "Content-Type": "application/json" }), hostKey && { "X-Host": hostKey });
          const r = yield fetch("/api/" + path, { method, headers, body: body && JSON.stringify(body) }).catch(() => {
            throw new Error(t("The karaoke PC can't be reached."));
          });
          const d = yield r.json().catch(() => ({}));
          if (!r.ok) throw new Error(typeof d.detail === "string" ? message(d.detail) : t("Something went wrong."));
          return d;
        });
      }
      var say = (text, calm) => {
        $("#add-error").textContent = text;
        $("#add-error").className = calm ? "calm" : "";
      };
      var me = singer($("#singer"));
      var signed = (n) => (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n);
      var timer;
      var drawn = "";
      var queued = "";
      var next = [];
      var first = null;
      var change = (...call) => api(...call).then(refresh, (e) => say(e.message));
      var pick = (id) => {
        say("");
        return change("next", { id, singer: me() });
      };
      var book = new Songbook($("#tools"), (songs) => {
        const now = JSON.stringify([songs, next.map((s) => [s.id, s.mine, s.singers])]);
        if (now === drawn) return;
        drawn = now;
        $("#songs").replaceChildren(...songs.map((s) => {
          const at = next.findIndex((n) => n.id === s.id), joins = at >= 0 && me() && !next[at].singers.includes(me());
          return card(
            s,
            "",
            clock(s.duration),
            book.star(s),
            el2("button", { className: "pick", textContent: at < 0 ? t("Sing") : joins ? t("Join in") : t("No. {0}", at + 1), disabled: at >= 0 && !joins, onclick: (e) => {
              e.target.disabled = true;
              pick(s.id).then(() => {
                drawn = "";
                book.show();
              });
            } })
          );
        }));
        $("#none").hidden = !!songs.length;
        $("#none").textContent = book.songs.length ? t("No song in the songbook matches.") : t("No songs yet. Add the first one above.");
      });
      $("#singer").addEventListener("change", () => book.show());
      function refresh() {
        return __async(this, null, function* () {
          clearTimeout(timer);
          try {
            const [d, party] = yield Promise.all([api("songs"), api("party")]);
            next = party.next;
            showJobs($("#jobs"), d.jobs);
            lineUp(d.jobs);
            book.set(d.songs);
            if (d.jobs.some((j) => j.stage !== "failed")) timer = setTimeout(refresh, 2e3);
          } catch (e) {
            say(e.message);
            timer = setTimeout(refresh, 5e3);
          }
        });
      }
      var until = (at) => (watch.song && watch.running ? watch.song.duration - watch.at() : 0) + next.slice(0, at).reduce((sum, s) => sum + (s.duration || 240) + 20, 0);
      function lineUp(jobs) {
        var _a2, _b;
        $("#queue").hidden = !next.length;
        const wait = next.map((s, i) => Math.round(until(i) / 60)), now = JSON.stringify([next, wait, jobs.map((j) => [j.id, j.left && Math.ceil(j.left / 60)])]);
        if (now !== queued) {
          queued = now;
          $("#queue ol").replaceChildren(...next.map((s, i) => {
            var _a3;
            const job = jobs.find((j) => j.id === s.id), who = people(s.singers);
            const when = !s.ready ? (job == null ? void 0 : job.left) ? remaining(job.left) : t("still being prepared") : wait[i] < 1 ? t("in a moment") : t("in about {0} min", wait[i]);
            const row = el2(
              "li",
              { className: s.mine ? "mine" : "" },
              el2("div", {}, el2("strong", { textContent: name(s) }), el2("small", { textContent: [who, when].filter(Boolean).join(" · ") })),
              el2("button", { className: "vote", ariaPressed: String(s.voted), ariaLabel: t("Vote for {0}", name(s)), textContent: "👍 " + (s.votes || ""), onclick: () => change("next/".concat(s.id, "/vote"), {}) })
            );
            if (s.mine || hostKey) row.append(el2(
              "span",
              { className: "key" },
              el2("b", { textContent: t("Key") }),
              " ",
              ...[-1, 1].map((d) => el2("button", { textContent: d < 0 ? "−" : "+", ariaLabel: d < 0 ? t("Lower") : t("Higher"), disabled: Math.abs(s.key + d) > 6, onclick: () => change("next/".concat(s.id, "/key"), { key: s.key + d }, "PUT") })),
              el2("button", { className: "quiet", textContent: t("Remove"), onclick: () => change("next/" + s.id, null, "DELETE") }),
              hostKey && i ? el2("button", { className: "quiet", textContent: t("Move to the top"), onclick: () => change("next/".concat(s.id, "/first"), {}) }) : ""
            ));
            (_a3 = row.querySelector(".key button")) == null ? void 0 : _a3.after(el2("output", { textContent: signed(s.key) }));
            return row;
          }));
        }
        const top = next.find((s) => s.ready);
        $("#turn").hidden = !(top == null ? void 0 : top.mine);
        if (top == null ? void 0 : top.mine) {
          $("#turn").textContent = t("You're next! Get ready for “{0}”.", name(top));
          if (first !== top.id && ((_a2 = navigator.userActivation) == null ? void 0 : _a2.hasBeenActive)) (_b = navigator.vibrate) == null ? void 0 : _b.call(navigator, [80, 60, 80]);
        }
        first = (top == null ? void 0 : top.mine) ? top.id : null;
      }
      setInterval(() => {
        if (next.length && !document.hidden) refresh();
      }, 3e4);
      uploads($("#add"), say, (d) => pick(d.id));
      var press = (what, value = 0) => api("control", { do: what, value }).catch((e) => say(e.message));
      var touched = 0;
      if (hostKey) {
        $("#host").hidden = false;
        for (const [id, what] of [["again", "again"], ["play", "toggle"], ["skip", "skip"], ["back", "back"]]) $("#h-" + id).onclick = () => press(what);
        $("#host .key").onclick = (e) => e.target.value && e.target.tagName === "BUTTON" && press("key", +e.target.value);
        for (const what of ["music", "voice"]) $("#h-" + what).oninput = (e) => {
          touched = performance.now();
          clearTimeout(press[what]);
          press[what] = setTimeout(() => press(what, +e.target.value), 80);
        };
      }
      function control(d) {
        if (!hostKey) return;
        $("#h-play").innerHTML = '<svg viewBox="0 0 24 24"><path d="'.concat(d.playing ? "M6 4h4v16H6zM14 4h4v16h-4z" : "M7 4v16l13-8z", '"/></svg>');
        $("#h-key").textContent = signed(d.key || 0);
        if (d.id && performance.now() - touched > 1500) {
          $("#h-music").value = d.music;
          $("#h-voice").value = d.voice;
        }
      }
      control({});
      $("#cheer").append(...["👏", "❤️", "🔥", "😂", "🎉", "🤘", "🐱", "🍅"].map((x) => el2("button", { textContent: x, onclick: () => {
        var _a2;
        (_a2 = navigator.vibrate) == null ? void 0 : _a2.call(navigator, 15);
        api("react", { emoji: x }).catch((e) => say(e.message));
      } })));
      var stage = $("#stage");
      var watch = new Watch(stage, api, (song) => {
        $("#live").hidden = !song;
        $("#now").textContent = song ? name(song) : "";
        lineUp([]);
        if (!song) return;
        $("#live-song").textContent = name(song);
        $("#live-artist").textContent = song.artist || "";
        const img = $("#live img");
        img.hidden = !song.cover;
        if (song.cover) img.src = "/media/".concat(song.id, "/cover.jpg");
      });
      function look(on) {
        if (on === !stage.hidden) return;
        stage.hidden = !on;
        $("#home").hidden = on;
        document.body.classList.toggle("watching", on);
        if (on) {
          watch.start();
          $("#back").focus({ preventScroll: true });
        } else {
          watch.stop();
          if (document.fullscreenElement) document.exitFullscreen();
        }
      }
      $("#along").onclick = () => {
        history.pushState({ watching: true }, "");
        look(true);
      };
      $("#back").onclick = () => {
        var _a2;
        return ((_a2 = history.state) == null ? void 0 : _a2.watching) ? history.back() : look(false);
      };
      addEventListener("popstate", () => {
        var _a2;
        return look(!!((_a2 = history.state) == null ? void 0 : _a2.watching));
      });
      var _a;
      if ((_a = history.state) == null ? void 0 : _a.watching) look(true);
      $("#full").hidden = !document.documentElement.requestFullscreen;
      $("#full").onclick = () => __async(null, null, function* () {
        if (document.fullscreenElement) return document.exitFullscreen();
        try {
          yield document.documentElement.requestFullscreen({ navigationUI: "hide" });
          yield screen.orientation.lock("landscape");
        } catch (e) {
        }
      });
      var news = new EventSource("/api/events");
      news.onmessage = (e) => {
        var _a2;
        const d = JSON.parse(e.data);
        if (d.type === "show") {
          watch.follow(d);
          $("#live-state").textContent = ((_a2 = d.singers) == null ? void 0 : _a2.length) ? t("On stage now: {0}", people(d.singers)) : t("On stage now");
          control(d);
        } else if (d.type === "control") return;
        else if (d.type === "react") {
          if (watch.open) watch.party.emoji(d.emoji);
        } else refresh();
      };
      news.onopen = () => {
        refresh();
        watch.catchUp();
        api("show").then(control, () => {
        });
      };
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
  var import_remote = __toESM(require_remote());
})();
