/* Makes static/old: the app for browsers from about 2018 on, as found in TVs. Run it after every change in static:
     npm install --no-save esbuild@0.28.2 && node tools/old/build.cjs
   esbuild converts the language, shims.js adds missing functions, and the styles are rewritten below. */
const esbuild = require("esbuild"), fs = require("fs"), path = require("path");
const from = path.resolve(process.argv[2] || path.join(__dirname, "../../static")), to = path.join(from, "old"), target = "chrome53";
const NOTE = "Made by tools/old/build.cjs. Don't edit.";
fs.mkdirSync(to, { recursive: true });

/* ---------- scripts ---------- */
const WAITS = 'await fetch(lang + ".json").then(r => r.json()).catch(() => ({}))';
const words = {      // a script that isn't a module can't wait at its top level
  name: "words", setup(build) {
    build.onLoad({ filter: /i18n\.js$/ }, args => {
      const text = fs.readFileSync(args.path, "utf8");
      if (!text.includes(WAITS)) throw new Error("i18n.js loads its words in a new way");
      return { contents: text.replace(WAITS, `(() => { try { const r = new XMLHttpRequest(); r.open("GET", lang + ".json", false); r.send(); return JSON.parse(r.responseText); } catch { return {}; } })()`) };
    });
  },
};

/* ---------- styles ---------- */
/** Splits at a character outside of brackets and quotes. */
function split(text, at) {
  const parts = [""];
  let depth = 0, quote = "";
  for (const c of text) {
    if (quote) { if (c === quote) quote = ""; } else if (c === '"' || c === "'") quote = c; else if ("([".includes(c)) depth++; else if (")]".includes(c)) depth--;
    if (c === at && !depth && !quote) parts.push(""); else parts[parts.length - 1] += c;
  }
  return parts.map(p => p.trim());
}
/** Finds `name(…)` in a text: [before, inside, after]. */
function call(text, name) {
  const m = new RegExp(`(^|[^\\w-])${name}\\(`).exec(text);
  if (!m) return null;
  const start = m.index + m[0].length;
  let depth = 1, i = start;
  for (; depth; i++) { if (text[i] === "(") depth++; if (text[i] === ")") depth--; }
  return [text.slice(0, m.index + m[1].length), text.slice(start, i - 1), text.slice(i)];
}
/** a:is(b,c) becomes a b and a c. */
function selectors(s) {
  const m = call(s, ":is");
  return m ? split(m[1], ",").flatMap(one => selectors(m[0] + one + m[2])) : [s];
}
/** The value for browsers that can't compare lengths. A landscape screen is assumed. */
function plain(v) {
  let m;
  while ((m = call(v, "clamp"))) v = m[0] + split(m[1], ",")[1] + m[2];
  while ((m = call(v, "max"))) { const a = split(m[1], ","); v = m[0] + (a.find(x => x.includes("var(")) || a[0]) + m[2]; }
  while ((m = call(v, "min"))) { const a = split(m[1], ","); v = m[0] + (a.find(x => /^[\d.]+rem$/.test(x)) || a.find(x => x.endsWith("vh")) || a[0]) + m[2]; }
  return v;
}
const SIDES = { "padding-inline": ["padding-left", "padding-right"], "padding-block": ["padding-top", "padding-bottom"], "margin-inline": ["margin-left", "margin-right"] };
const ENDS = { "inset-inline-end": "right", "margin-inline-end": "margin-right", "padding-inline-end": "padding-right" };
function declaration(d) {
  const i = d.indexOf(":"), name = d.slice(0, i).trim(), v = d.slice(i + 1).trim().replace(/\s+/g, " ").replace(/([\d.])cqw/g, "$1vw").replace(/([\d.])cqh/g, "$1vh");
  if (name === "container-type" || name === "aspect-ratio") return [];
  if (SIDES[name]) return SIDES[name].flatMap(n => declaration(`${n}: ${v}`));
  if (ENDS[name]) return declaration(`${ENDS[name]}: ${v}`);
  if (name === "float") return [`float: ${v.replace("inline-start", "left")}`];
  if (name === "appearance") return [`-webkit-appearance: ${v}`, `appearance: ${v}`];
  if (name === "overflow-wrap" && v === "anywhere") return ["word-break: break-word"];
  const old = plain(v);
  return old === v || name.startsWith("--") || v.includes("var(") ? [`${name}: ${old}`] : [`${name}: ${old}`, `${name}: ${v}`];
}
/** Without spaces between flexible boxes, the boxes get margins. */
function spaces(sels, decls) {
  const get = n => (decls.find(d => d.startsWith(n + ":")) || "").slice(n.length + 1).trim();
  if (get("display") !== "flex" || !get("gap")) return "";
  const [row, column = row] = get("gap").split(" "), wrap = get("flex-wrap") === "wrap", down = get("flex-direction") === "column";
  const one = down ? `margin-bottom: ${row}` : `margin-right: ${column}${wrap ? `; margin-bottom: ${row}` : ""}`;
  return `${sels.map(s => `.nogap ${s} > :not(:last-child)`).join(", ")} { ${one}; }\n`;
}
function rules(css) {
  let out = "", i = 0;
  while (i < css.length) {
    const open = css.indexOf("{", i);
    if (open < 0) break;
    let depth = 1, end = open + 1;
    for (let q = ""; depth; end++) { const c = css[end]; if (q) { if (c === q) q = ""; } else if (c === '"' || c === "'") q = c; else if (c === "{") depth++; else if (c === "}") depth--; }
    const head = css.slice(i, open).trim().replace(/\s+/g, " "), body = css.slice(open + 1, end - 1);
    i = end;
    if (/^@(media|container)/.test(head)) { out += `${head.replace("@container", "@media")} {\n${rules(body)}}\n`; continue; }
    if (/^@(-webkit-)?keyframes/.test(head)) { out += `${head} {${body.replace(/([\d.])cqh/g, "$1vh")}}\n`; continue; }
    const decls = split(body, ";").filter(Boolean).flatMap(declaration);
    if (head.startsWith("@")) { out += `${head} { ${decls.join("; ")}; }\n`; continue; }
    // One selector that a browser doesn't know spoils the whole rule, so those that need a new one stand alone.
    const all = split(head, ",").flatMap(selectors).filter(s => !s.includes(":has(")), odd = all.filter(s => /:focus-visible|::/.test(s)), sels = all.filter(s => !odd.includes(s));
    for (const group of [sels, ...odd.map(s => [s])]) if (group.length && decls.length) out += `${group.join(", ")} { ${decls.join("; ")}; }\n${spaces(group, decls)}`;
  }
  return out;
}

(async () => {
  for (const name of ["app", "remote"])
    await esbuild.build({
      stdin: { contents: `import "./shims.js"; import ${JSON.stringify(path.join(from, name + ".js").replace(/\\/g, "/"))};`, resolveDir: __dirname },
      outfile: path.join(to, name + ".js"), absWorkingDir: path.dirname(from), bundle: true, format: "iife", target, charset: "utf8", banner: { js: `/* ${NOTE} */` }, plugins: [words], logLevel: "warning",
    });
  const extra = fs.readFileSync(path.join(__dirname, "old.css"), "utf8");
  for (const name of ["style", "home", "remote"]) {
    const { code } = await esbuild.transform(fs.readFileSync(path.join(from, name + ".css"), "utf8"), { loader: "css", target, charset: "utf8" });
    fs.writeFileSync(path.join(to, name + ".css"), `/* ${NOTE} */\n${rules(code.replace(/\/\*[\s\S]*?\*\//g, "")).replace("url(bricolage", "url(../bricolage")}${name === "home" ? extra : ""}`);
  }
  console.log("Written to", to);
})().catch(e => { console.error(e.message); process.exit(1); });
