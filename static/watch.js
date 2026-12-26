/* Follows the main screen: the same picture and lyrics at the same moment, without the sound. */
import { Party, Rhythm, SCENES } from "./show.js";
import { light, Picture, SharedClock } from "./sync.js";
import { Words } from "./words.js";
const SILENT = 15;      // seconds without a word from the main screen until it counts as gone

export class Watch {
  /** `stage` holds the same elements as the player's. `changed` is called when another song is on, or none. */
  constructor(stage, api, changed) {
    const $ = s => stage.querySelector(s);
    Object.assign(this, { stage, api, changed, video: $("#video"), scene: $("#scene"), show: { id: null }, song: null, open: false, seen: 0, loads: 0 });
    this.words = new Words({ root: $("#lyrics"), box: $("#lines"), ball: $("#ball"), count: $("#count") });
    this.party = new Party($("#party")); this.rhythm = new Rhythm(); this.clock = new SharedClock();
    this.picture = new Picture(this.video, ms => this.at(ms), () => this.lighten());
    new ResizeObserver(() => this.words.refresh()).observe(stage);
    document.fonts.ready.then(() => this.words.refresh());
    // The screen or the network may have slept.
    document.addEventListener("visibilitychange", () => { if (!document.hidden) this.catchUp(); });
    setInterval(() => this.clock.ask(2), 30000);
  }
  /** The moment of the song that everybody hears at a performance.now(). */
  at(ms = performance.now()) {
    const s = this.show, p = this.running ? s.position + this.clock.at(ms) - s.at : s.position || 0;
    return Math.min(Math.max(0, p), this.song?.duration ?? Infinity);
  }
  get running() { return this.show.playing && performance.now() - this.seen < SILENT * 1000; }
  async catchUp() {
    await this.clock.ask();
    const s = await this.api("show").catch(() => null);
    if (s && !(s.id && s.playing && s.now - s.at > SILENT)) this.follow(s); else if (s) this.follow({ id: null });
  }
  async follow(show) {
    const was = this.at(), ran = this.running, other = show.id !== this.show.id;
    this.show = show; this.seen = performance.now();
    if (show.back) { this.stage.dataset.back = show.back; if (this.stage.dataset.style !== show.style) { this.stage.dataset.style = show.style; this.words.refresh(); } }
    if (other || show.id && !this.song) {
      const me = ++this.loads;
      this.song = null; this.words.clear(); this.video.removeAttribute("src"); this.video.load();
      if (!show.id) return this.changed(null);
      const song = await this.api("songs/" + show.id).catch(() => null);
      if (me !== this.loads) return;
      this.song = song;
      if (song) { this.words.set(song.lyrics); this.rhythm.times = song.beats || []; this.picture.late = song.late || 0; this.load(); }
      return this.changed(song);
    }
    if (this.usesVideo && this.open) {
      if (!this.running) { this.video.pause(); if (this.video.readyState) this.video.currentTime = Math.max(0, this.at() - this.picture.late); }
      else if (!ran || Math.abs(this.at() - was) > .4) this.picture.join();
    }
  }
  get usesVideo() { return this.song?.video && ["video", "dim"].includes(this.show.back); }
  load() {      // the picture is only fetched by phones that show it
    if (this.open && this.song?.video && !this.video.getAttribute("src")) { this.video.src = `/media/${this.song.id}/${light(this.song)}`; this.video.currentTime = Math.max(0, this.at() - this.picture.late); }
  }
  lighten() {      // this phone can't keep up with the full picture
    const s = this.song;
    if (!s?.small || this.video.src.endsWith(s.small)) return;
    try { localStorage.setItem("karaoke.light", 1); } catch { }
    this.video.src = `/media/${s.id}/${s.small}`;
  }
  start() { this.open = true; this.last = 0; this.load(); if (this.usesVideo && this.running) this.picture.join(); this.draw(); }
  stop() { this.open = false; cancelAnimationFrame(this.frame); this.video.pause(); this.video.removeAttribute("src"); this.video.load(); }
  draw() {
    if (!this.open) return;
    this.frame = requestAnimationFrame(() => this.draw());
    const wall = performance.now() / 1000, dt = Math.min(.1, wall - (this.last || wall)), t = this.at(performance.now() + 12), on = this.running;
    this.last = wall;
    this.stage.classList.toggle("waiting", !this.song || this.show.playing && !on);
    if (!this.song) return;
    const lyrics = t - (this.show.nudge || 0);
    this.words.draw(lyrics, this.stage.dataset.style);
    const box = this.party.canvas.getBoundingClientRect(), k = Math.min(1.5, devicePixelRatio), W = Math.round(box.width * k), H = Math.round(box.height * k);
    for (const c of [this.scene, this.party.canvas]) if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    const line = this.words.line, now = this.song.lyrics.lines[line]?.words.some(w => lyrics >= w.s && lyrics < w.e);
    const m = this.rhythm.imagine(t, on ? dt : 0, on && now);
    m.line = Math.max(0, line);
    SCENES[this.show.back]?.(this.scene.getContext("2d"), W, H, wall, dt, m);
    this.party.frame(wall, dt, m, true);
    if (!this.usesVideo) { if (!this.video.paused) this.video.pause(); }
    else if (on && t < this.video.duration - .5) this.picture.follow();
    else if (!on && !this.video.paused) this.video.pause();
  }
}
