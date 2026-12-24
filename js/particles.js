import { CFG } from './config.js';
import { Pool } from './pool.js';

// Purely cosmetic, so plain Math.random is fine here: nothing reads it back.
export class Particles extends Pool {
  constructor() {
    super(CFG.pools.particles, () => ({
      x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, tint: 'ash', size: 1, home: false,
    }));
  }
  add(x, y, vx, vy, life, tint, size = 1, home = false) {
    const p = this.spawn();
    if (!p) return;
    p.x = x; p.y = y; p.vx = vx; p.vy = vy;
    p.life = p.max = life; p.tint = tint; p.size = size; p.home = home;
  }
  burst(x, y, n, speed, life, tint, size = 1) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.3 + Math.random() * 0.7);
      this.add(x, y, Math.cos(a) * v, Math.sin(a) * v, life * (0.6 + Math.random() * 0.4), tint, size);
    }
  }
  update(player) {
    for (let i = this.count - 1; i >= 0; i--) {
      const p = this.items[i];
      if (--p.life <= 0) { this.kill(i); continue; }
      if (p.home) {           // absorbed shots spiral into Tanith
        p.vx += (player.x - p.x) * 0.035;
        p.vy += (player.y - p.y) * 0.035;
      }
      p.vx *= 0.93; p.vy *= 0.93;
      p.x += p.vx; p.y += p.vy;
    }
  }
}
