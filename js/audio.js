import { CFG } from './config.js';
import { SONGS } from './music.js';

// All sound is synthesised here: effects first, then the music voices.
export class Audio {
  constructor() { this.ctx = null; this.last = {}; this.absorbStep = 0; this.song = null; this.sound = 1; this.tune = 1; }

  // Browsers only allow sound after a key press or click.
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.setup(new AC());
      setInterval(() => this.schedule(), 40);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  setup(ctx) {
      this.ctx = ctx;
      this.master = this.ctx.createGain();
      this.master.gain.value = CFG.audio.master;
      const comp = this.ctx.createDynamicsCompressor();
      this.master.connect(comp).connect(this.ctx.destination);
      this.fx = ctx.createGain();
      this.fx.gain.value = this.sound;
      this.fx.connect(this.master);
      const len = this.ctx.sampleRate;
      this.noiseBuf = this.ctx.createBuffer(1, len, len);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      // music has its own bus, with a long dark reverb
      this.bus = ctx.createGain();
      this.bus.gain.value = 0;
      this.bus.connect(this.master);
      const rl = Math.floor(len * 3.2), ir = ctx.createBuffer(2, rl, len);
      for (let c = 0; c < 2; c++) {
        const q = ir.getChannelData(c);
        let lp = 0;
        for (let i = 0; i < rl; i++) { lp += ((Math.random() * 2 - 1) - lp) * 0.35; q[i] = lp * (1 - i / rl) ** 3; }
      }
      const rev = ctx.createConvolver(), wet = ctx.createGain();
      rev.buffer = ir; wet.gain.value = 0.5;
      this.send = ctx.createGain(); this.send.gain.value = 0.5;
      this.send.connect(rev).connect(wet).connect(this.bus);
  }

  sleep(on) { if (this.ctx) on ? this.ctx.suspend() : this.ctx.resume(); }

  // Both 0 to 1.
  volume(sound, tune) {
    this.sound = sound * sound; this.tune = tune * tune;      // even steps to the ear
    this.fx?.gain.setTargetAtTime(this.sound, this.ctx.currentTime, 0.02);
  }

  // Called every frame with the song that should be playing.
  music(name, ducked = false) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (name !== this.song) {
      this.song = name; this.step = 0;
      this.nextStep = now + 0.35;
      this.bus.gain.cancelScheduledValues(now);
      this.bus.gain.setTargetAtTime(0, now, 0.12);
      this.level = 0;
    }
    const want = !name ? 0 : (ducked ? CFG.audio.ducked : CFG.audio.music) * this.tune;
    if (want !== this.level && now > this.nextStep - 0.1 || (want !== this.level && this.level > 0)) {
      this.level = want;
      this.bus.gain.cancelScheduledValues(now);
      this.bus.gain.setTargetAtTime(want, now, 0.2);
    }
  }

  schedule() {
    const song = SONGS[this.song];
    if (!song || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    if (this.nextStep < now - 0.3) this.nextStep = now + 0.05;   // woke from sleep
    while (this.nextStep < now + 0.25) {
      for (const e of song.steps[this.step]) VOICES[e.voice](this, this.nextStep, e.note, e.vel, e.len * song.stepTime);
      this.nextStep += song.stepTime;
      this.step = (this.step + 1) % song.steps.length;
    }
  }

  // one enveloped oscillator into the music bus
  note(type, f, t, dur, vol, { attack = 0.01, release = 0.1, cutoff = 0, detune = 0, slide = 0, send = 0, vibrato = 0 } = {}) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), end = t + dur + release;
    o.type = type; o.detune.value = detune;
    o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    if (vibrato) {
      const l = c.createOscillator(), lg = c.createGain();
      l.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(vibrato, t + 0.5);
      l.connect(lg).connect(o.detune); l.start(t); l.stop(end);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.setValueAtTime(vol, Math.max(t + attack, t + dur));
    g.gain.linearRampToValueAtTime(0.0001, end);
    let head = o;
    if (cutoff) { const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = cutoff; o.connect(lp); head = lp; }
    head.connect(g).connect(this.bus);
    if (send) { const s = c.createGain(); s.gain.value = send; g.connect(s).connect(this.send); }
    o.start(t); o.stop(end + 0.02);
  }

  hush(t, dur, vol, type, freq, send = 0) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf; s.loop = true; f.type = type; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.bus);
    if (send) { const q = c.createGain(); q.gain.value = send; g.connect(q).connect(this.send); }
    s.start(t, Math.random() * 0.5); s.stop(t + dur);
  }

  env(vol, dur, delay) {
    const g = this.ctx.createGain(), t = this.ctx.currentTime + delay;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(this.fx);
    return g;
  }

  tone(type, f0, f1, dur, vol, delay = 0) {
    const o = this.ctx.createOscillator(), t = this.ctx.currentTime + delay;
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    o.connect(this.env(vol, dur, delay));
    o.start(t); o.stop(t + dur + 0.02);
  }

  noise(kind, f0, f1, dur, vol, delay = 0) {
    const s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter();
    const t = this.ctx.currentTime + delay;
    s.buffer = this.noiseBuf; s.loop = true;
    f.type = kind; f.Q.value = 1.2;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    s.connect(f).connect(this.env(vol, dur, delay));
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }

  play(name) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    if (now - (this.last[name] ?? -1) < (GAP[name] ?? 0)) return;
    // absorbs climb a minor scale while they keep coming, then fall back
    if (name === 'absorb')
      this.absorbStep = now - (this.last.absorb ?? -1) < 0.35 ? Math.min(this.absorbStep + 1, 14) : 0;
    this.last[name] = now;
    SOUNDS[name]?.(this);
  }
}

const hz = n => 440 * 2 ** ((n - 69) / 12);
const VOICES = {
  drone(a, t, n, v, d) {
    a.note('triangle', hz(n), t, d, v, { attack: 0.5, release: 0.8 });
    a.note('sawtooth', hz(n), t, d, v * 0.5, { attack: 0.8, release: 0.8, cutoff: 210, detune: 7 });
    a.note('sawtooth', hz(n + 12), t, d, v * 0.25, { attack: 1, release: 0.8, cutoff: 260, detune: -9 });
  },
  pad(a, t, n, v, d) {
    for (const det of [-8, 8]) a.note('sawtooth', hz(n), t, d, v, { attack: 1.2, release: 1, cutoff: 620, detune: det, send: 0.6 });
  },
  choir(a, t, n, v, d) {
    for (const det of [-11, 9]) a.note('sawtooth', hz(n), t, d, v, { attack: 0.18, release: 0.25, cutoff: 1150, detune: det, send: 0.5, vibrato: 10 });
  },
  viol(a, t, n, v, d) { a.note('sawtooth', hz(n), t, d * 0.94, v, { attack: 0.12, release: 0.3, cutoff: 1400, send: 0.8, vibrato: 18 }); },
  bell(a, t, n, v) {
    [[1, 1, 2.6], [2.76, 0.45, 1.5], [5.4, 0.2, 0.7], [0.5, 0.5, 3]].forEach(([m, k, d]) => {
      const c = a.ctx, o = c.createOscillator(), g = c.createGain(), s = c.createGain();
      o.frequency.value = hz(n) * m;
      g.gain.setValueAtTime(v * k, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      s.gain.value = 0.9; o.connect(g).connect(a.bus); g.connect(s).connect(a.send);
      o.start(t); o.stop(t + d);
    });
  },
  organ(a, t, n, v, d) {
    for (const [m, k] of [[1, 1], [2, 0.55], [3, 0.28], [4, 0.18]]) a.note('sine', hz(n) * m, t, d, v * k, { attack: 0.09, release: 0.35, send: 0.5 });
  },
  pluck(a, t, n, v) { a.note('triangle', hz(n), t, 0.05, v, { attack: 0.003, release: 0.22, send: 0.7 }); },
  drip(a, t, n, v) { a.note('sine', hz(n), t, 0.05, v, { slide: hz(n) * 1.5, attack: 0.002, release: 0.12, send: 1 }); },
  anvil(a, t, n, v) { for (const f of [523, 1245, 2093]) a.note('triangle', f, t, 0.03, v * 0.4, { attack: 0.001, release: 0.35, send: 0.6 }); a.hush(t, 0.06, v * 0.5, 'highpass', 4000); },
  heart(a, t, n, v) { a.note('sine', 72, t, 0.16, v, { slide: 36, attack: 0.004, release: 0.14, send: 0.2 }); },
  breath(a, t, n, v) { a.hush(t, 0.7, v, 'bandpass', 900, 0.8); },
  saw(a, t, n, v, d) {
    a.note('sawtooth', hz(n), t, d * 0.7, v, { attack: 0.004, release: 0.05, cutoff: 780 });
    a.note('square', hz(n - 12), t, d * 0.7, v * 0.5, { attack: 0.004, release: 0.05, cutoff: 320 });
  },
  drum(a, t, n, v) { a.note('sine', 130, t, 0.13, v, { slide: 42, attack: 0.002, release: 0.1, send: 0.25 }); a.hush(t, 0.05, v * 0.25, 'lowpass', 900); },
  snare(a, t, n, v) { a.hush(t, 0.2, v, 'bandpass', 1500, 0.5); a.note('triangle', 190, t, 0.06, v, { slide: 120, attack: 0.002, release: 0.05 }); },
  tick(a, t, n, v) { a.hush(t, 0.05, v, 'highpass', 6500); },
};

const GAP = { breath: 0.12, throw: 0.05, slash: 0.05, shootFire: 0.06, shootIce: 0.06, absorb: 0.045, enemyHit: 0.05, strongHit: 0.07, enemyShot: 0.07, burstHit: 0.04, killSmall: 0.05, chip: 0.05, stone: 0.07, grind: 0.12, static: 0.1, thunder: 0.12, omen: 0.1 };
const MINOR = [0, 2, 3, 5, 7, 8, 10];
const SOUNDS = {
  shootFire: a => { a.tone('triangle', 430, 170, 0.07, 0.07); a.noise('bandpass', 900, 400, 0.05, 0.05); },
  shootIce: a => a.tone('triangle', 980, 620, 0.05, 0.055),
  menu: a => a.tone('triangle', 330, 320, 0.05, 0.12),
  select: a => { a.tone('sine', 392, 392, 0.12, 0.14); a.tone('sine', 587, 587, 0.24, 0.12, 0.06); },
  absorb: a => {
    const s = a.absorbStep;
    const f = 392 * 2 ** ((MINOR[s % 7] + 12 * Math.floor(s / 7)) / 12);
    a.tone('sine', f, f * 1.01, 0.16, 0.2);
    a.tone('triangle', f * 2, f * 2, 0.07, 0.07);
  },
  switchFire: a => { a.noise('bandpass', 300, 1800, 0.2, 0.55); a.tone('sawtooth', 110, 220, 0.14, 0.12); },
  switchIce: a => { a.tone('triangle', 1568, 1560, 0.24, 0.17); a.tone('sine', 2349, 2340, 0.3, 0.13, 0.03); a.noise('highpass', 6000, 3500, 0.08, 0.16); },
  hit: a => { a.tone('sawtooth', 190, 34, 0.55, 0.55); a.noise('lowpass', 2400, 90, 0.5, 0.8); },
  death: a => { a.tone('triangle', 220, 41, 1.6, 0.4, 0.15); a.noise('lowpass', 700, 50, 1.4, 0.5, 0.1); },
  burst: a => { a.tone('sawtooth', 90, 660, 0.3, 0.22); a.noise('bandpass', 400, 4000, 0.35, 0.5); },
  burstHit: a => a.tone('square', 520, 130, 0.09, 0.09),
  ready: a => { a.tone('sine', 523, 523, 0.2, 0.16); a.tone('sine', 784, 784, 0.35, 0.16, 0.08); },
  deny: a => a.tone('square', 130, 95, 0.09, 0.09),
  enemyShot: a => a.noise('bandpass', 900, 350, 0.09, 0.16),
  enemyHit: a => a.noise('bandpass', 1500, 700, 0.035, 0.1),
  strongHit: a => { a.noise('bandpass', 2300, 900, 0.05, 0.16); a.tone('triangle', 780, 520, 0.05, 0.05); },
  chip: a => a.noise('bandpass', 2600, 1400, 0.05, 0.2),
  static: a => { for (let i = 0; i < 7; i++) a.noise('highpass', 5200, 3800, 0.035, 0.12, i * 0.11 + Math.random() * 0.04); },
  thunder: a => { a.noise('highpass', 2600, 500, 0.14, 0.6); a.noise('lowpass', 900, 50, 1.3, 0.9, 0.03); a.tone('sine', 90, 28, 0.8, 0.4, 0.03); },
  gust: a => { a.noise('bandpass', 280, 900, 1.3, 0.7); a.noise('bandpass', 900, 350, 2.2, 0.55, 1.1); },
  breath: a => { a.noise('bandpass', 420, 260, 0.26, 0.3); a.tone('sawtooth', 62, 48, 0.24, 0.07); },
  throw: a => { a.noise('bandpass', 1900, 500, 0.22, 0.4); a.tone('triangle', 300, 120, 0.16, 0.14); },
  slash: a => { a.noise('highpass', 5200, 1500, 0.16, 0.32); a.tone('triangle', 1720, 980, 0.2, 0.06); },
  shriek: a => { a.tone('sawtooth', 1250, 520, 0.6, 0.13); a.tone('square', 1310, 480, 0.55, 0.05, 0.03); a.noise('bandpass', 2600, 1200, 0.5, 0.25); },
  stone: a => a.noise('bandpass', 3200, 1800, 0.03, 0.09),
  grind: a => { a.noise('lowpass', 260, 190, 1.0, 0.7); a.noise('bandpass', 620, 380, 0.9, 0.22); a.tone('sawtooth', 48, 42, 0.9, 0.12); },
  slam: a => { a.tone('sine', 120, 30, 0.45, 0.7); a.noise('lowpass', 1400, 80, 0.4, 0.8); },
  clank: a => { for (const f of [820, 1310, 2140]) a.tone('triangle', f, f * 0.97, 0.22, 0.07); a.noise('highpass', 3000, 1800, 0.1, 0.2); },
  creak: a => { for (let i = 0; i < 6; i++) a.tone('sawtooth', 95 + i * 13, 70 + i * 9, 0.09, 0.13, i * 0.12 + (i % 2) * 0.03); a.noise('bandpass', 500, 260, 0.7, 0.14); },
  crack: a => { a.noise('highpass', 1200, 300, 0.12, 0.5); a.noise('lowpass', 1800, 120, 0.4, 0.6, 0.02); },
  caw: a => { for (const d of [0, 0.17]) { a.tone('sawtooth', 760, 430, 0.13, 0.07, d); a.noise('bandpass', 1700, 1000, 0.13, 0.22, d); } },
  omen: a => { a.tone('sine', 174, 233, 0.5, 0.13); a.tone('sine', 185, 247, 0.5, 0.09); },
  roar: a => { a.tone('sawtooth', 105, 42, 1.5, 0.4); a.tone('sawtooth', 141, 57, 1.3, 0.22, 0.04); a.noise('bandpass', 850, 180, 1.5, 0.9); },
  killSmall: a => a.noise('lowpass', 2200, 300, 0.14, 0.35),
  killMid: a => { a.noise('lowpass', 1500, 110, 0.4, 0.6); a.tone('triangle', 170, 55, 0.35, 0.3); },
  kill: a => { a.noise('lowpass', 1600, 60, 0.8, 0.8); a.tone('triangle', 130, 32, 0.8, 0.5); },
};
