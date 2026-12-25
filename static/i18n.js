// The English text is the key. To add a language, translate de.json into e.g. fr.json and list it here.
const LANGUAGES = ["en", "de"];
/** The first of the browser's preferred languages that we speak. */
export const lang = navigator.languages.map(l => l.slice(0, 2).toLowerCase()).find(l => LANGUAGES.includes(l)) || "en";
const words = lang === "en" ? {} : await fetch(lang + ".json").then(r => r.json()).catch(() => ({}));

export const t = (text, ...values) => (words[text] ?? text).replace(/\{(\d)\}/g, (_, i) => values[i]);

const patterns = Object.keys(words).filter(k => k.includes("{0}"))
  .map(k => [k, new RegExp("^" + k.split(/\{\d\}/).map(s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("(.*)") + "$", "s")]);
/** Translates a finished message from the server, where the values are already filled in. */
export function message(text) {
  if (words[text]) return words[text];
  for (const [key, re] of patterns) { const m = re.exec(text); if (m) return t(key, ...m.slice(1)); }
  return text;
}

export function translatePage() {
  document.documentElement.lang = lang;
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
