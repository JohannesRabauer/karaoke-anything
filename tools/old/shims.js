/* What the app uses and browsers from 2017 to 2022 lack. Only part of the converted copy, see build.cjs. */
const add = (on, name, value) => { if (on && !(name in on)) Object.defineProperty(on, name, { value, writable: true, configurable: true }); };

add(Element.prototype, "replaceChildren", function (...nodes) { while (this.lastChild) this.removeChild(this.lastChild); this.append(...nodes); });
for (const [prop, attr] of [["ariaLabel", "aria-label"], ["ariaPressed", "aria-pressed"]])
  if (!(prop in Element.prototype)) Object.defineProperty(Element.prototype, prop, { get() { return this.getAttribute(attr); }, set(v) { this.setAttribute(attr, v); }, configurable: true });

add(Object, "entries", o => Object.keys(o).map(k => [k, o[k]]));
add(Object, "values", o => Object.keys(o).map(k => o[k]));
add(String.prototype, "padStart", function (n, c = " ") { return c.repeat(Math.max(0, n - this.length)) + this; });
const node = x => x instanceof Node ? x : document.createTextNode(x);
for (const P of [Element.prototype, DocumentFragment.prototype]) add(P, "append", function (...nodes) { for (const x of nodes) this.appendChild(node(x)); });
add(Element.prototype, "after", function (...nodes) { for (const x of nodes.reverse()) this.parentNode.insertBefore(node(x), this.nextSibling); });

const pen = CanvasRenderingContext2D.prototype;
add(pen, "roundRect", function (x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath();
});

/* Names of languages in their own words, lists, and letters. Marks and joined emojis stay with the letter before them. */
const OWN = { en: "English", zh: "中文", hi: "हिन्दी", es: "español", ar: "العربية", fr: "français", de: "Deutsch", it: "italiano", pt: "português", nl: "Nederlands", pl: "polski", ru: "русский", uk: "українська", tr: "Türkçe", ja: "日本語", ko: "한국어", sv: "svenska", da: "dansk", no: "norsk", fi: "suomi", cs: "čeština", el: "Ελληνικά", he: "עברית", la: "Latina" };
add(Intl, "DisplayNames", class { of(code) { return OWN[code] || code.toUpperCase(); } });
add(Intl, "ListFormat", class { format(list) { return list.length < 2 ? list.join("") : list.slice(0, -1).join(", ") + " & " + list[list.length - 1]; } });
add(Intl, "Segmenter", class {
  segment(text) {
    const parts = [];
    let index = 0, joined = false;
    for (const c of text) {
      const last = parts[parts.length - 1];
      if (last && (joined || /[\u0300-\u036f\u0900-\u0903\u093a-\u094f\u0951-\u0957\u0962\u0963\u064b-\u065f\u0670\u200d\ufe0f\u3099\u309a]/.test(c) || /^\ud83c[\udffb-\udfff]$/.test(c))) last.segment += c;
      else parts.push({ segment: c, index });
      joined = c === "\u200d" || c === "\u094d"; index += c.length;
    }
    return parts;
  }
});

/* Full screen under its old name */
if (!Element.prototype.requestFullscreen && Element.prototype.webkitRequestFullscreen) {
  Element.prototype.requestFullscreen = function () { this.webkitRequestFullscreen(); return Promise.resolve(); };
  Object.defineProperty(document, "fullscreenElement", { get: () => document.webkitFullscreenElement });
  document.exitFullscreen = () => document.webkitExitFullscreen();
  document.addEventListener("webkitfullscreenchange", () => document.dispatchEvent(new Event("fullscreenchange")));
}

if (!window.AudioContext) window.AudioContext = window.webkitAudioContext;
add(window, "ResizeObserver", class {
  constructor(tell) { this.tell = tell; }
  observe(target) {
    let was;
    setInterval(() => { const now = target.offsetWidth + "x" + target.offsetHeight; if (now !== was) { was = now; this.tell([{ target }]); } }, 250);
  }
});

/* Before 2020 the spaces between flexible boxes were not supported, and there is no way to ask in CSS. */
const box = document.createElement("div"), two = [0, 1].map(() => box.appendChild(document.createElement("i")));
box.style.cssText = "display:flex;flex-direction:column;row-gap:1px;position:absolute";
document.body.appendChild(box);
if (box.scrollHeight !== 1) document.documentElement.classList.add("nogap");
box.remove();
