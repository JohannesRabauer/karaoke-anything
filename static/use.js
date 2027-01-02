/* What somebody wants from a song: to perform it and do some parts themselves, or to learn one part.
   The home page and the player show the same choice, and this device remembers it. */
import { t } from "./i18n.js";
import { el, people } from "./songbook.js";
export const PARTS = { voice: () => t("Singing"), drums: () => t("Drums"), guitar: () => t("Guitar") };
const read = (k, d) => { try { return JSON.parse(localStorage.getItem("karaoke." + k)) ?? d; } catch { return d; } };

export class Use {
  /** Shows the choice in each of `places` and calls `changed()` when it is made. */
  constructor(places, changed) {
    const known = p => p in PARTS;
    this.changed = changed; this.mode = read("use", "") === "learn" ? "learn" : "perform";
    this.mine = [].concat(read("mine", ["voice"])).filter(known); this.lesson = known(read("lesson", "")) ? read("lesson", "") : "drums";
    this.places = places.map(place => {
      const tabs = el("div", { className: "tabs" }, ...[["perform", t("Perform")], ["learn", t("Learn")]].map(([value, textContent]) => el("button", { type: "button", value, textContent, onclick: () => this.set({ mode: value }) })));
      const hint = el("p"), picks = el("div", { className: "picks" }, ...Object.keys(PARTS).map(value => el("button", { type: "button", value, textContent: PARTS[value](), onclick: () => this.pick(value) })));
      place.append(tabs, hint, picks);
      return { tabs, hint, picks };
    });
    this.show();
  }
  get learning() { return this.mode === "learn"; }
  /** Whether the person does this part, so that it has a slider of its own. */
  has(part) { return this.learning ? this.lesson === part : this.mine.includes(part); }
  /** Whether the instruments have to be taken apart for this. */
  get apart() { return this.learning || this.mine.some(p => p !== "voice"); }
  get summary() { return this.learning ? t("Learning: {0}", PARTS[this.lesson]()) : this.mine.length ? t("You: {0}", people(this.mine.map(p => PARTS[p]()))) : t("Just listening"); }
  pick(part) {
    if (this.learning) this.set({ lesson: part });
    else this.set({ mine: Object.keys(PARTS).filter(p => (p === part) !== this.mine.includes(p)) });
  }
  set(what) {
    Object.assign(this, what);
    try { for (const [k, v] of [["use", this.mode], ["mine", this.mine], ["lesson", this.lesson]]) localStorage.setItem("karaoke." + k, JSON.stringify(v)); } catch { }
    this.show(); this.changed();
  }
  show() {
    for (const { tabs, hint, picks } of this.places) {
      for (const b of tabs.children) b.setAttribute("aria-pressed", b.value === this.mode);
      for (const b of picks.children) b.setAttribute("aria-pressed", this.has(b.value));
      hint.textContent = this.learning ? t("What do you want to learn? The notes are written down by ear, with some mistakes.") : t("What do you do yourself? The song plays the rest.");
    }
  }
}
