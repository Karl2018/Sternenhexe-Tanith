// A look-ahead bot used to prove patterns are survivable. It never fires a
// Burst and never switches shield more often than the fairness limit allows.
import { CFG } from '../js/config.js';

const REACH = CFG.player.hitHalf + CFG.shots.hitRadius + 1;   // 1 px safety margin
const R2 = CFG.shield.radius ** 2;
const LOOK = 54, COMMIT = 14;
const B = CFG.player.bounds;

export class Bot {
  constructor() { this.sinceSwitch = 999; this.shortest = Infinity; this.switches = 0; }

  think(game) {
    this.sinceSwitch++;
    const p = game.player;
    const near = [];
    for (let i = 0; i < game.shots.count; i++) {
      const s = game.shots.items[i];
      if (Math.hypot(s.x - p.x, s.y - p.y) < 260) near.push(s);
    }
    let best = null, bestScore = -Infinity;
    const canSwitch = this.sinceSwitch >= CFG.fairness.minSwitchWarning;
    for (const sw of canSwitch ? [false, true] : [false])
      for (const focus of [false, true])
        for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
          if (!dx && !dy && focus) continue;
          const score = this.rate(p, near, dx, dy, focus, sw);
          if (score > bestScore) { bestScore = score; best = { dx, dy, focus, switch: sw }; }
        }
    if (best.switch) {
      this.shortest = Math.min(this.shortest, this.sinceSwitch);
      this.sinceSwitch = 0; this.switches++;
    }
    return { fire: false, burst: false, ...best };
  }

  rate(p, near, dx, dy, focus, sw) {
    const el = sw ? 1 - p.shield : p.shield;
    const v = (focus ? CFG.player.focusSpeed : CFG.player.speed) / (Math.hypot(dx, dy) || 1);
    let x = p.x, y = p.y, score = 0;
    const taken = new Set();
    for (let t = 1; t <= LOOK; t++) {
      if (t <= COMMIT) {
        x = Math.max(B.left, Math.min(B.right, x + dx * v));
        y = Math.max(B.top, Math.min(B.bottom, y + dy * v));
      }
      for (const s of near) {
        if (taken.has(s)) continue;
        const sx = s.x + s.vx * t - x, sy = s.y + s.vy * t - y;
        if (s.el === el) { if (sx * sx + sy * sy < R2) { taken.add(s); score += 4; } }
        else if (Math.abs(sx) < REACH && Math.abs(sy) < REACH) return -1000 + t * 10 + score * 0.01;
      }
    }
    return score - Math.abs(x - 180) * 0.03 - Math.abs(y - 390) * 0.05 - (sw ? 3 : 0) - (dx || dy ? 0.2 : 0);
  }
}
