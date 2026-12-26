// Keeps the picture on the sound. The sound is the master clock and is never touched.
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const median = a => [...a].sort((x, y) => x - y)[a.length >> 1];

/** Tells which moment of the audio context is leaving the speakers at a given performance.now(). */
export class SoundClock {
  constructor(ctx) { this.ctx = ctx; this.offsets = []; this.extra = 0; }
  sample() {
    const c = this.ctx, wall = performance.now() / 1000, plain = c.currentTime - (c.outputLatency || c.baseLatency || 0) - wall;
    const o = c.getOutputTimestamp?.();
    let off = o?.performanceTime ? o.contextTime - o.performanceTime / 1000 : plain;
    if (Math.abs(off - plain) > .5) off = plain;        // some browsers report nonsense here
    // Readings jitter by a few ms, and a change of speaker moves them for good.
    if (this.offsets.length && Math.abs(off - median(this.offsets)) > .06) { if (++this.odd > 6) this.offsets = []; else return; }
    this.odd = 0;
    this.offsets.push(off);
    if (this.offsets.length > 40) this.offsets.shift();
    this.offset = this.offsets.reduce((a, b) => a + b, 0) / this.offsets.length;
  }
  reset() { this.offsets = []; this.offset = null; }
  /** `extra` is a delay the browser can't know about, such as a TV or a Bluetooth speaker. */
  heard(ms = performance.now()) { if (this.offset == null) this.sample(); return ms / 1000 + this.offset - this.extra; }
}

/** The server's clock, read from another device. The quickest answers tell it best: over Wi-Fi to within a few milliseconds. */
export class SharedClock {
  answers = []; offset = 0;
  async ask(times = 6) {
    for (let i = 0; i < times; i++) {
      try {
        const a = performance.now(), server = await (await fetch("/api/clock", { cache: "no-store" })).json(), b = performance.now();
        this.answers.push({ trip: b - a, offset: server - (a + b) / 2000 });
      } catch { break; }
    }
    this.answers.splice(0, this.answers.length - 24);      // clocks drift apart, so old answers have to go
    if (this.answers.length) this.offset = this.answers.reduce((x, y) => y.trip < x.trip ? y : x).offset;
  }
  at(ms = performance.now()) { return ms / 1000 + this.offset; }
}

/** Phones and tablets, and devices that turned out to be slow, get the light copy of a video. */
export const light = song => song.small && (matchMedia("(pointer:coarse)").matches || localStorage.getItem("karaoke.light")) ? song.small : song.video;

/**
 * Keeps a muted video on the sound. Small errors are corrected by its speed, which nobody sees. For large ones it jumps
 * ahead by as long as this device was seen to need for a jump, and then holds still until the sound gets there.
 */
export class Picture {
  constructor(video, soundAt, tooSlow) {
    Object.assign(this, { video, soundAt, tooSlow, late: 0, errors: [], settle: 0, off: 0, lead: +localStorage.getItem("karaoke.lead") || (matchMedia("(pointer:coarse)").matches ? .8 : .3), hold: 0, jumps: [], seen: 0, chasing: 0 });
    if (video.requestVideoFrameCallback) {
      const frame = (now, m) => { this.see(m.mediaTime - this.want(m.expectedDisplayTime)); video.requestVideoFrameCallback(frame); };
      video.requestVideoFrameCallback(frame);
    } else this.blind = true;
  }
  // Where the video should be. `late` is how much later the song's sound file is than its picture.
  want(ms) { return this.soundAt(ms) - this.late; }
  fresh() { this.errors = []; this.hold = this.chasing = 0; this.jumped = false; this.seen = performance.now(); }
  /** Puts the video at a moment and waits until it can roll. Never holds the song up for long. */
  async cue(t) {
    const v = this.video;
    this.fresh(); this.jumps = []; v.playbackRate = 1; v.pause();
    // A video that has just been given its file reports no seek, so either event may tell that it is ready.
    const ready = new Promise(r => { v.onseeked = v.oncanplay = () => { if (v.readyState > 2 && !v.seeking) r(); }; setTimeout(r, 1200); });
    v.currentTime = Math.max(0, t - this.late);
    await ready;
    v.onseeked = v.oncanplay = null;
  }
  roll() { this.fresh(); this.settle = 0; this.video.play().catch(() => { }); }
  /** Joins a song that is already playing. */
  join() { this.jumps = []; this.jump(); this.video.play().catch(() => { }); }
  jump() {
    const now = performance.now();
    this.fresh(); this.jumped = true; this.settle = now + 80; this.video.playbackRate = 1;
    this.jumps = [...this.jumps.filter(t => now - t < 30000), now];
    if (this.jumps.length > 3) this.tooSlow?.();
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
    if (this.jumped) {      // what this jump took is the best guess for the next one
      this.jumped = false;
      this.lead = clamp(this.lead - off + .15, .15, 8);
      try { localStorage.setItem("karaoke.lead", this.lead.toFixed(2)); } catch { }
    }
    if (off > .3) { this.hold = now + off * 1000; v.pause(); return; }
    if (off < -.3 && this.may(now)) return this.jump();
    const rate = Math.abs(off) < (v.playbackRate === 1 ? .015 : .006) ? 1 : clamp(1 - off * 2.5, .5, 1.75);
    if (Math.abs(rate - v.playbackRate) > .004) v.playbackRate = rate;
    // A device that can't play faster than normal never catches up by speed.
    if (off > -.08) this.chasing = 0; else if (!this.chasing) this.chasing = now; else if (now - this.chasing > 2500 && this.may(now)) this.jump();
  }
  /** Every further jump in half a minute has to wait longer, so that a hopeless device shows a film and not a slide show. */
  may(now) { const n = this.jumps.length; return !n || now - this.jumps[n - 1] > (n < 3 ? 400 : 2000 * n); }
  /** To be called with every drawing while the song plays. */
  follow() {
    const v = this.video, now = performance.now();
    if (this.hold) { if (now >= this.hold - 20 && !v.seeking) { this.fresh(); this.settle = now + 80; v.play().catch(() => { }); } return; }
    if (v.paused) { if (!v.seeking) this.join(); return; }
    if (this.blind && v.readyState > 2) this.see(v.currentTime - this.want(now));
  }
}
