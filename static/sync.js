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

/** Steers a muted video by its speed, so corrections are invisible. */
export class Picture {
  constructor(video, soundAt) {
    Object.assign(this, { video, soundAt, late: 0, errors: [], settle: 0, off: 0 });
    if (video.requestVideoFrameCallback) {
      const frame = (now, m) => { this.see(m.mediaTime - this.want(m.expectedDisplayTime)); video.requestVideoFrameCallback(frame); };
      video.requestVideoFrameCallback(frame);
    } else this.blind = true;
  }
  // Where the video should be. `late` is how much later the song's sound file is than its picture.
  want(ms) { return this.soundAt(ms) - this.late; }
  /** Puts the video at a moment and waits until it can roll. Never holds the song up for long. */
  async cue(t) {
    const v = this.video;
    this.errors = []; v.playbackRate = 1; v.pause();
    // A video that has just been given its file reports no seek, so either event may tell that it is ready.
    const ready = new Promise(r => { v.onseeked = v.oncanplay = () => { if (v.readyState > 2 && !v.seeking) r(); }; setTimeout(r, 1200); });
    v.currentTime = Math.max(0, t - this.late);
    await ready;
    v.onseeked = v.oncanplay = null;
  }
  roll() { this.errors = []; this.settle = 0; this.video.play().catch(() => { }); }
  /** Joins a song that is already playing. */
  join() { this.jump(); this.roll(); }
  jump() { this.errors = []; this.settle = performance.now() + 250; this.video.currentTime = Math.max(0, this.want(performance.now()) + .25); }
  see(error) {
    const v = this.video;
    if (v.paused || v.seeking || performance.now() < this.settle) return;
    this.errors.push(error);
    if (this.errors.length > 3) this.errors.shift();
    const off = this.off = median(this.errors);
    if (Math.abs(off) > 1.2) { if (this.errors.length > 2) this.jump(); return; }
    const rate = Math.abs(off) < (v.playbackRate === 1 ? .015 : .006) ? 1 : clamp(1 - off * 2.5, .5, 2);
    if (Math.abs(rate - v.playbackRate) > .004) v.playbackRate = rate;
  }
  tick() { if (this.blind && this.video.readyState > 2) this.see(this.video.currentTime - this.want(performance.now())); }
}
