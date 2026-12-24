import { CFG, FIRE, ICE } from './config.js';
import { text } from './font.js';

// Enabled with ?debug=1
export class Debug {
  constructor(game) {
    this.game = game;
    this.hitboxes = false;
    this.stress = false;
    this.frames = []; this.work = [];
  }

  keys(raw) {
    const g = this.game;
    for (const code of raw) {
      if (code === 'KeyI') g.invincible = !g.invincible;
      if (code === 'KeyH') this.hitboxes = !this.hitboxes;
      if (code === 'KeyT') this.stress = !this.stress;
      if (code === 'KeyB') g.player.meter = CFG.arcane.max;
      if (code === 'KeyG') {
        const ids = Object.keys(CFG.difficulty);
        g.setDifficulty(ids[(ids.indexOf(g.difficulty) + 1) % ids.length]);
      }
      const n = /^Digit([1-9])$/.exec(code)?.[1];
      if (n && n <= g.stage.sections.length) g.goTo(g.stageIndex, n - 1);
    }
  }

  // Keeps at least 400 shots alive to test the frame rate.
  tick() {
    if (!this.stress) return;
    const s = this.game.shots;
    while (s.count < 400)
      s.fire(Math.random() * CFG.view.w, Math.random() * 60, Math.PI * (0.2 + Math.random() * 0.6),
        1 + Math.random() * 1.5, Math.random() < 0.5 ? FIRE : ICE);
  }

  frame(now, workMs) {
    this.frames.push(now); this.work.push(workMs);
    while (this.frames[0] < now - 1000) { this.frames.shift(); this.work.shift(); }
  }

  get stats() {
    const f = this.frames, n = f.length;
    const fps = n > 1 ? (n - 1) * 1000 / (f[n - 1] - f[0]) : 0;
    return { fps, avg: this.work.reduce((a, b) => a + b, 0) / (n || 1), max: Math.max(0, ...this.work) };
  }

  draw(g) {
    const { fps, avg, max } = this.stats, game = this.game;
    const on = b => b ? 'ON' : 'OFF';
    const lines = [
      `FPS ${fps.toFixed(0)}  WORK ${avg.toFixed(1)} MAX ${max.toFixed(1)}MS`,
      `SHOTS ${game.shots.count}  PARTICLES ${game.particles.count}`,
      `I INVINCIBLE ${on(game.invincible)}`,
      `H HITBOXES ${on(this.hitboxes)}`,
      `T 400 SHOTS ${on(this.stress)}`,
      `G ${game.diff.label}   B FILL METER`,
      ...game.stage.sections.map((s, i) => `${i + 1} ${s}`),
    ];
    lines.forEach((l, i) => text(g, l, 8, 40 + i * 10, '#7fae7a'));
  }
}
