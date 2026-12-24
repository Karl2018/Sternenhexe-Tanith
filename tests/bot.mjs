// A look-ahead bot used to prove patterns are survivable. It never fires a
// Burst and never switches shield more often than the fairness limit allows.
import { CFG } from '../js/config.js';
import { segsTouch } from '../js/obstacles.js';

const REACH = CFG.player.hitHalf + CFG.shots.hitRadius + 1;   // 1 px safety margin
const R2 = CFG.shield.radius ** 2;
const LOOK = 54, STEP = 2;
const COMMITS = [8, 26];        // how long a candidate move is held
const B = CFG.player.bounds;

export class Bot {
  constructor({ fire = false, homeY = 390 } = {}) { this.fire = fire; this.homeY = homeY; this.sinceSwitch = 999; this.shortest = Infinity; this.switches = 0; }

  think(game) {
    this.sinceSwitch++;
    const p = game.player;
    const near = [];
    for (let i = 0; i < game.shots.count; i++) {
      const s = game.shots.items[i];
      if (Math.hypot(s.x - p.x, s.y - p.y) < 260) near.push(s);
    }
    // Branches: future poses, but a branch that has not started creaking is
    // assumed to stay put. No peeking.
    const wood = game.obstacles.filter(o => o.alive).map(o => {
      const blind = o.kind !== 'still' && o.age < o.trigger, w = [];
      for (let t = STEP; t <= LOOK; t += STEP) w.push(o.world(o.age + t, blind));
      return w;
    });
    // a person also sees a slow bough coming from far off
    this.far = game.obstacles.filter(o => o.alive).flatMap(o => {
      const blind = o.kind !== 'still' && o.age < o.trigger;
      const falling = o.kind !== 'still' && !blind;
      const times = falling ? [58, 62, 66, 70, 74, 78, 82, 86, 90, 95, 100, 110, 125, 150, 180, 210] : [62, 80, 100, 125, 150, 180, 210];
      return times.map(t => o.world(o.age + t, blind));
    });
    const bodies = game.enemies.filter(e => e.alive && !e.harmless);
    // drift towards something worth shooting
    this.homeX = 180;
    if (this.fire) {
      const target = bodies.filter(e => e.y > 10 && e.y < p.y - 60).sort((a, b) => b.maxHp - a.maxHp)[0];
      const thin = game.obstacles.find(o => o.thin);
      if (target) this.homeX = target.x; else if (thin) this.homeX = 180 + thin.side * 60;
    }
    let best = null, bestScore = -Infinity;
    const canSwitch = this.sinceSwitch >= CFG.fairness.minSwitchWarning;
    for (const sw of canSwitch ? [false, true] : [false])
      for (const focus of [false, true])
        for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const commit of COMMITS) {
          if (!dx && !dy && (focus || commit !== COMMITS[0])) continue;
          const score = this.rate(p, near, wood, bodies, dx, dy, focus, sw, commit);
          if (score > bestScore) { bestScore = score; best = { dx, dy, focus, switch: sw }; }
        }
    if (best.switch) {
      this.shortest = Math.min(this.shortest, this.sinceSwitch);
      this.sinceSwitch = 0; this.switches++;
    }
    return { fire: this.fire, burst: false, ...best };
  }

  rate(p, near, wood, bodies, dx, dy, focus, sw, commit) {
    const el = sw ? 1 - p.shield : p.shield;
    const v = (focus ? CFG.player.focusSpeed : CFG.player.speed) / (Math.hypot(dx, dy) || 1);
    let x = p.x, y = p.y, score = 0;
    const safe = p.invuln;
    const taken = new Uint8Array(near.length);
    for (let t = 1; t <= LOOK; t++) {
      if (t <= commit) {
        x = Math.max(B.left, Math.min(B.right, x + dx * v));
        y = Math.max(B.top, Math.min(B.bottom, y + dy * v));
      }
      for (let i = 0; i < near.length; i++) {
        if (taken[i]) continue;
        const s = near[i], sx = s.x + s.vx * t - x, sy = s.y + s.vy * t - y;
        if (s.el === el) { if (sx * sx + sy * sy < R2) { taken[i] = 1; score += 4; } }
        else if (t > safe && sx < REACH && sx > -REACH && sy < REACH && sy > -REACH) return -1000 + t * 10 + score * 0.01;
      }
      if (t % STEP || t <= safe) continue;
      for (const w of wood) if (segsTouch(w[t / STEP - 1], x, y, 4)) return -1000 + t * 10;
      for (const e of bodies) {
        const bx = e.x + e.vx * t - x, by = e.y + e.vy * t - y, r = e.r + 6;
        if (bx * bx + by * by < r * r) return -1000 + t * 10;
        if (e.limbs && segsTouch(e.limbs, x - e.vx * t, y - e.vy * t, 6)) return -1000 + t * 10;
      }
    }
    for (const w of this.far) if (segsTouch(w, x, y, 14)) score -= 15;
    const hy = y - this.homeY;
    return score - Math.abs(x - this.homeX) * 0.03 - Math.abs(hy) * 0.05 - (sw ? 3 : 0) - (dx || dy ? 0.2 : 0);
  }
}
