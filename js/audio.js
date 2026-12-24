import { CFG } from './config.js';

// Small synthesised effects. Music arrives with Stage 1.
export class Audio {
  constructor() { this.ctx = null; this.last = {}; this.absorbStep = 0; }

  // Browsers only allow sound after a key press or click.
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = CFG.audio.master;
      const comp = this.ctx.createDynamicsCompressor();
      this.master.connect(comp).connect(this.ctx.destination);
      const len = this.ctx.sampleRate;
      this.noiseBuf = this.ctx.createBuffer(1, len, len);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  env(vol, dur, delay) {
    const g = this.ctx.createGain(), t = this.ctx.currentTime + delay;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(this.master);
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

const GAP = { shoot: 0.06, absorb: 0.045, enemyHit: 0.05, enemyShot: 0.07, burstHit: 0.04 };
const MINOR = [0, 2, 3, 5, 7, 8, 10];
const SOUNDS = {
  shoot: a => a.tone('triangle', 620, 240, 0.06, 0.07),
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
  kill: a => { a.noise('lowpass', 1600, 60, 0.8, 0.8); a.tone('triangle', 130, 32, 0.8, 0.5); },
};
