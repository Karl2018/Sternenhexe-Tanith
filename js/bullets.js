import { CFG } from './config.js';
import { Pool } from './pool.js';

const { w: W, h: H } = CFG.view;
export const SHOT_ANGLES = 32;
const TAU = Math.PI * 2;

// Enemy shots: always fire or ice.
export class EnemyShots extends Pool {
  constructor() {
    super(CFG.pools.shots, () => ({ x: 0, y: 0, vx: 0, vy: 0, el: 0, dir: 0, age: 0 }));
  }
  fire(x, y, angle, speed, el) {
    const s = this.spawn();
    if (!s) return;
    s.x = x; s.y = y;
    s.vx = Math.cos(angle) * speed;
    s.vy = Math.sin(angle) * speed;
    s.el = el; s.age = 0;
    s.dir = ((Math.round(angle / TAU * SHOT_ANGLES) % SHOT_ANGLES) + SHOT_ANGLES) % SHOT_ANGLES;
  }
  update() {
    const m = CFG.shots.margin;
    for (let i = this.count - 1; i >= 0; i--) {
      const s = this.items[i];
      s.x += s.vx; s.y += s.vy; s.age++;
      if (s.x < -m || s.x > W + m || s.y < -m || s.y > H + m) this.kill(i);
    }
  }
}

// Tanith's ordinary bolts, of whichever element she wears. Only the Arcane
// Burst is violet.
export class Bolts extends Pool {
  constructor() {
    super(CFG.pools.bolts, () => ({ x: 0, y: 0, vx: 0, vy: 0, el: 0 }));
  }
  fire(x, y, vx, vy, el = 0) {
    const b = this.spawn();
    if (b) { b.x = x; b.y = y; b.vx = vx; b.vy = vy; b.el = el; }
  }
  update() {
    for (let i = this.count - 1; i >= 0; i--) {
      const b = this.items[i];
      b.x += b.vx; b.y += b.vy;
      if (b.y < -12 || b.x < -8 || b.x > W + 8) this.kill(i);
    }
  }
}

// Arcane Burst bolts: fan out, then curve into enemies.
export class HomingBolts extends Pool {
  constructor() {
    super(CFG.pools.homing, () => ({ x: 0, y: 0, a: 0, wait: 0, age: 0, target: null }));
  }
  launch(n) {
    for (let i = 0; i < n; i++) {
      const b = this.spawn();
      if (!b) return;
      const side = i % 2 ? 1 : -1;
      const k = n > 1 ? i / (n - 1) : 0;
      b.a = -Math.PI / 2 + side * (0.5 + 1.5 * k);
      b.wait = Math.floor(i * CFG.arcane.launchDelay);
      b.age = 0;
      b.target = null;
    }
  }
  update(game) {
    const A = CFG.arcane;
    for (let i = this.count - 1; i >= 0; i--) {
      const b = this.items[i];
      if (b.wait > 0) {
        b.wait--;
        b.x = game.player.x; b.y = game.player.y;
        continue;
      }
      if (!b.target || !b.target.alive) b.target = nearest(game.enemies, b);
      if (b.target && b.age > 7) {
        let d = Math.atan2(b.target.y - b.y, b.target.x - b.x) - b.a;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        const turn = A.boltTurn + b.age * A.boltTurnGrowth;
        b.a += Math.max(-turn, Math.min(turn, d));
      }
      b.x += Math.cos(b.a) * A.boltSpeed;
      b.y += Math.sin(b.a) * A.boltSpeed;
      const out = b.x < -40 || b.x > W + 40 || b.y < -40 || b.y > H + 40;
      if (++b.age > A.boltLife || (out && !b.target)) this.kill(i);
      else game.particles.add(b.x, b.y, 0, 0, 13, 'violet', 2);
    }
  }
}

function nearest(enemies, p) {
  let best = null, bd = Infinity;
  for (const e of enemies) {
    if (!e.alive || e.y < 0) continue;
    const d = (e.x - p.x) ** 2 + (e.y - p.y) ** 2;
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}
