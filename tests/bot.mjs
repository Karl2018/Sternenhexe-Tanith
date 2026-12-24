// A look-ahead bot used to prove patterns are survivable. It never fires a
// Burst and never switches shield more often than the fairness limit allows.
import { CFG } from '../js/config.js';
import { segsTouch, rectTouch } from '../js/obstacles.js';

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
    const stone = game.obstacles.filter(o => o.alive && o.wall);
    this.rects = stone.map(o => Array.from({ length: LOOK + 1 }, (_, t) => o.at(o.age + t, o.age)));
    // walls eat shots: note when each one will be stopped
    this.stop = near.map(s => {
      for (let t = 1; t <= LOOK; t += 2) for (const r of this.rects)
        if (rectTouch(r[t], s.x + s.vx * t, s.y + s.vy * t, 0)) return t;
      return Infinity;
    });
    const wood = game.obstacles.filter(o => o.alive && !o.wall && !o.cloud && (!o.bolt || o.shown)).map(o => {
      if (o.bolt) return Array.from({ length: LOOK / STEP }, (_, i) => o.live(o.age + (i + 1) * STEP) || o.live(o.age + (i + 1) * STEP - 1) ? o.world(o.age + (i + 1) * STEP) : []);
      const blind = o.kind !== 'still' && o.age < o.trigger, w = [];
      for (let t = STEP; t <= LOOK; t += STEP) w.push(o.world(o.age + t, blind));
      return w;
    });
    // a person also sees a slow bough coming from far off
    this.far = game.obstacles.filter(o => o.alive && !o.wall && !o.cloud && !o.bolt).flatMap(o => {
      const blind = o.kind !== 'still' && o.age < o.trigger;
      const falling = o.kind !== 'still' && !blind;
      const times = falling ? [58, 62, 66, 70, 74, 78, 82, 86, 90, 95, 100, 110, 125, 150, 180, 210] : [62, 80, 100, 125, 150, 180, 210];
      return times.map(t => o.world(o.age + t, blind));
    });
    this.push = game.push;
    const bodies = game.enemies.filter(e => e.alive && !e.harmless);
    // drift towards something worth shooting
    this.homeX = 180;
    if (this.fire) {
      const target = bodies.filter(e => e.y > 10 && e.y < p.y - 60).sort((a, b) => b.maxHp - a.maxHp)[0];
      const thin = game.obstacles.find(o => o.thin);
      if (target) {
        // a column with a clear shot, not one behind a block
        const clear = x => !game.obstacles.some(o => o.wall && x > o.rect[0] - 6 && x < o.rect[2] + 6 && o.rect[1] < p.y && o.rect[3] > target.y);
        this.homeX = [0, -12, 12, -22, 22].map(d => target.x + d).find(clear) ?? target.x;
      }
      else if (thin) this.homeX = 180 + thin.side * 60;
    }
    this.pull = 0.03;
    if (stone.length) this.route(p, stone);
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

  // Plans a way through the walls on a coarse grid: which column to head for
  // so that the gap is reached in time. Sees announced moves only.
  route(p, stone) {
    const N = 34, DT = 8, T = 30, X = i => 15 + i * 10, reach = 2;
    const y = Math.min(p.y, this.homeY + 10);
    const free = (i, t) => !stone.some(o => rectTouch(o.at(o.age + t, o.age), X(i), y, 7));
    // steps survivable from (column, time), then how near the wish column
    let next = Array.from({ length: N }, (_, i) => ({ n: 0, c: Math.abs(X(i) - this.homeX) * 0.02 }));
    let first = null;
    for (let k = T; k >= 1; k--) {
      const cur = [];
      for (let i = 0; i < N; i++) {
        if (!free(i, k * DT)) { cur.push({ n: -1, c: 0 }); continue; }
        let b = null, bj = i;
        for (let j = Math.max(0, i - reach); j <= Math.min(N - 1, i + reach); j++) {
          const q = next[j], c = q.c + Math.abs(j - i) * 0.1;
          if (!b || q.n > b.n || (q.n === b.n && c < b.c)) { b = { n: q.n, c }; bj = j; }
        }
        cur.push({ n: b.n + 1, c: b.c + Math.abs(X(i) - this.homeX) * 0.02, to: bj });
      }
      next = cur; first = cur;
    }
    let bi = Math.round((p.x - 15) / 10), b = null;
    const here = bi;
    for (let j = Math.max(0, here - 3); j <= Math.min(N - 1, here + 3); j++) {
      const q = first[j], c = q.c + Math.abs(j - here) * 0.1;
      if (!b || q.n > b.n || (q.n === b.n && c < b.c)) { b = { n: q.n, c }; bi = j; }
    }
    // follow the plan a few steps ahead
    this.homeX = X(first[bi].to ?? bi) + Math.sign((first[bi].to ?? bi) - here) * 14;
    this.pull = 0.35;
  }

  rate(p, near, wood, bodies, dx, dy, focus, sw, commit) {
    const el = sw ? 1 - p.shield : p.shield;
    const v = (focus ? CFG.player.focusSpeed : CFG.player.speed) / (Math.hypot(dx, dy) || 1);
    let x = p.x, y = p.y, score = 0;
    const safe = p.invuln;
    const taken = new Uint8Array(near.length);
    for (let t = 1; t <= LOOK; t++) {
      if (this.push) x = Math.max(B.left, Math.min(B.right, x + this.push));
      if (t <= commit) {
        x = Math.max(B.left, Math.min(B.right, x + dx * v));
        y = Math.max(B.top, Math.min(B.bottom, y + dy * v));
      }
      for (let i = 0; i < near.length; i++) {
        if (taken[i] || t > this.stop[i]) continue;
        const s = near[i], sx = s.x + s.vx * t - x, sy = s.y + s.vy * t - y;
        if (s.el === el) { if (sx * sx + sy * sy < R2) { taken[i] = 1; score += 4; } }
        else if (t > safe && sx < REACH && sx > -REACH && sy < REACH && sy > -REACH) return -1000 + t * 10 + score * 0.01;
      }
      if (t <= safe) continue;
      for (const r of this.rects) if (rectTouch(r[t], x, y, 4)) return -1000 + t * 10;
      if (t % STEP) continue;
      for (const w of wood) if (segsTouch(w[t / STEP - 1], x, y, 4)) return -1000 + t * 10;
      for (const e of bodies) {
        const bx = e.x + e.vx * t - x, by = e.y + e.vy * t - y, r = e.r + 6;
        if (bx * bx + by * by < r * r) return -1000 + t * 10;
        if (e.limbs && segsTouch(e.limbs, x - e.vx * t, y - e.vy * t, 6)) return -1000 + t * 10;
      }
    }
    for (const w of this.far) if (segsTouch(w, x, y, 14)) score -= 15;
    const hy = y - this.homeY;
    return score - Math.abs(x - this.homeX) * this.pull - Math.abs(hy) * 0.05 - (sw ? 3 : 0) - (dx || dy ? 0.2 : 0);
  }
}
