import { CFG } from './config.js';

// Branches ignore the shield: touching one always hurts. A branch's pose is a
// pure function of its age, so every sweep and fall is predictable once the
// creaking starts.
const O = CFG.obstacles;
const { w: W, h: H } = CFG.view;

function rng(seed) {
  let s = (seed * 7919 + 17) % 2147483647;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

export class Branch {
  // side -1 left / 1 right; angle and to are tilts, positive = drooping
  constructor({ side, y = -24, len = 150, angle = 0, kind = 'still', to = 0.2, trigger = 60, thin = false, seed = 1 }) {
    Object.assign(this, { side, y0: y, len, angle, kind, to, trigger, thin });
    this.hp = thin ? O.thinHp : Infinity;
    this.age = 0; this.flash = 0; this.alive = true;
    this.local = grow(len, thin ? O.thinRadius : O.radius, seed);
    this.segs = this.world(0);
  }
  get warnEnd() { return this.trigger + O.warn; }
  get creaking() { return this.kind !== 'still' && this.age >= this.trigger && this.age < this.warnEnd; }

  pose(age, assumeStill = false) {
    const p = { x: this.side < 0 ? -5 : W + 5, y: this.y0 + CFG.scroll * age, rot: this.angle };
    if (this.kind === 'still' || assumeStill || age < this.trigger) return p;
    if (age < this.warnEnd) {
      const k = (age - this.trigger) / O.warn;
      p.rot += Math.sin(age * 1.7) * (0.012 + 0.03 * k);
      return p;
    }
    const t = age - this.warnEnd;
    if (this.kind === 'sweep') {
      const k = Math.min(1, t / O.sweepTime);
      p.rot += (this.to - this.angle) * k * k * (3 - 2 * k);
    } else {
      p.y += Math.min(0.5 * O.gravity * t * t, 1e4);
      p.x -= this.side * t * 0.2;
      p.rot += t * 0.005;
    }
    return p;
  }

  world(age, assumeStill) {
    const p = this.pose(age, assumeStill), c = Math.cos(p.rot), s = Math.sin(p.rot), m = -this.side;
    return this.local.map(q => [
      p.x + m * (q[0] * c - q[1] * s), p.y + q[0] * s + q[1] * c,
      p.x + m * (q[2] * c - q[3] * s), p.y + q[2] * s + q[3] * c, q[4], q[5]]);
  }

  update(game) {
    const was = this.age++;
    this.segs = this.world(this.age);
    if (this.flash > 0) this.flash--;
    if (this.kind !== 'still') {
      if (was < this.trigger && this.age >= this.trigger) game.sfx('creak');
      if (this.creaking && this.age % 3 === 0) {
        const q = this.segs[Math.floor(Math.random() * this.segs.length)];
        game.particles.add(q[2], q[3], (Math.random() - 0.5), 1 + Math.random(), 26, 'bone');
      }
      if (this.age === this.warnEnd) {
        game.sfx('crack'); game.shake(CFG.fx.shakeCrack);
        const q = this.segs[0];
        game.particles.burst(Math.max(4, Math.min(W - 4, q[2])), q[3], 16, 4, 26, 'bone', 2);
      }
    }
    if (Math.min(this.segs[0][1], this.segs[0][3]) > H + this.len + 20) this.alive = false;
  }

  touches(x, y, pad) { return segsTouch(this.segs, x, y, pad); }

  hit(game, n, x, y) {
    this.hp -= n; this.flash = 2;
    game.particles.add(x, y, (Math.random() - 0.5) * 3, 1, 14, 'bone', 2);
    if (this.hp > 0) { game.sfx('chip'); return; }
    this.alive = false;
    game.sfx('crack');
    game.score += CFG.score.branch * game.multiplier;
    for (const q of this.segs) game.particles.burst((q[0] + q[2]) / 2, (q[1] + q[3]) / 2, 4, 2.5, 34, 'bone', 2);
  }
}

// Masonry. Always hurts, and stops every shot from either side, so it is also
// cover. A wall slides by a list of moves { at, dx, dy, time }; each one is
// announced CFG.walls.warn ticks ahead unless it is marked quiet (a retreat).
export class Wall {
  constructor({ x, y, w, h, vy = CFG.scroll, kind = 'block', moves = [], ttl = Infinity }) {
    Object.assign(this, { x0: x, y0: y, w, h, vy, kind, moves, ttl });
    this.wall = true; this.alive = true; this.age = 0;
    this.rect = this.at(0);
  }
  // Position at a given age. `seen` hides moves not yet announced by then.
  at(age, seen = Infinity) {
    let x = this.x0, y = this.y0 + this.vy * age;
    for (const m of this.moves) {
      if (m.at >= age || m.at - CFG.walls.warn > seen) continue;
      let k = Math.min(1, (age - m.at) / m.time);
      k = m.time < 25 ? k * k : k * k * (3 - 2 * k);
      x += (m.dx ?? 0) * k; y += (m.dy ?? 0) * k;
    }
    return [x, y, x + this.w, y + this.h];
  }
  get warning() {
    return this.moves.find(m => !m.quiet && this.age >= m.at - CFG.walls.warn && this.age < m.at);
  }
  get settled() { return this.moves.every(m => this.age > m.at + m.time); }
  // announce a move now; it happens when the warning runs out
  moveTo(x, y, time) {
    const [cx, cy] = this.rect;
    if (Math.abs(x - cx) + Math.abs(y - cy) > 1) this.moves.push({ at: this.age + CFG.walls.warn, dx: x - cx, dy: y - cy, time });
  }
  update(game) {
    this.age++;
    this.rect = this.at(this.age);
    const [x0, y0, x1, y1] = this.rect;
    for (const m of this.moves) {
      if (m.quiet) continue;
      if (this.age === m.at - CFG.walls.warn + 1) game.sfx('grind');
      if (this.age === m.at + m.time && m.time < 25) {
        game.sfx('slam'); game.shake(CFG.fx.shakeSlam);
        const ex = m.dx > 0 ? x1 : x0;
        for (let i = 0; i < 14; i++) game.particles.add(ex, y0 + Math.random() * this.h, -Math.sign(m.dx) * Math.random() * 2, (Math.random() - 0.5) * 4, 30, 'bone', 2);
      }
    }
    if (this.warning && this.age % 3 === 0)
      game.particles.add(Math.max(0, x0) + Math.random() * (Math.min(W, x1) - Math.max(0, x0)), y1, 0, 1 + Math.random(), 24, 'bone');
    if (this.age > this.ttl || (this.vy > 0 && y0 > H + 12)) this.alive = false;
  }
  touches(x, y, pad) { return rectTouch(this.rect, x, y, pad); }
}

// Lightning. A thin line flickers along the exact path for
// CFG.lightning.warn ticks, then the bolt burns there briefly. Ends may drift
// with the clouds they join. `delay` keeps a link of a chain hidden until due.
export class Lightning {
  constructor({ x0, y0, x1, y1, vy = 0, delay = 0, warn = CFG.lightning.warn, strike = CFG.lightning.strike, r = CFG.lightning.radius, wake = false, slash = null }) {
    Object.assign(this, { x0, y0, x1, y1, vy, delay, warn, strike, r, wake: wake || slash !== null, slash });
    this.bolt = true; this.alive = true; this.age = 0;
    this.segs = this.world(0);
  }
  get shown() { return this.age >= this.delay; }
  get charge() { return Math.min(1, (this.age - this.delay) / this.warn); }
  live(age) { const t = age - this.delay - this.warn; return t >= 0 && t < this.strike; }
  world(age) { const d = this.vy * age; return [[this.x0, this.y0 + d, this.x1, this.y1 + d, this.r, this.r]]; }
  update(game) {
    this.age++;
    this.segs = this.world(this.age);
    const t = this.age - this.delay;
    if (t === 1 && this.slash === null) game.sfx('static');
    if (t === this.warn && this.slash !== null) game.sfx('slash');
    if (t === this.warn) {
      if (!this.wake) { game.sfx('thunder'); game.shake(CFG.fx.shakeCrack); game.flash = 5; }
      const s = this.segs[0];
      game.particles.burst(Math.max(4, Math.min(W - 4, s[2])), Math.min(H - 6, s[3]), 10, 4, 20, 'bolt', 2);
    }
    if (t >= this.warn + this.strike) this.alive = false;
  }
  touches(x, y, pad) { return this.live(this.age) && segsTouch(this.segs, x, y, pad); }
}

// Thrown spear: an aiming line first, then steel. Shields do not stop it.
export class Spear {
  constructor({ x, y, a, delay = 0 }) {
    Object.assign(this, { x, y, a, delay });
    this.bolt = true; this.spear = true; this.alive = true; this.age = 0;
    this.segs = this.world(0);
  }
  get shown() { return this.age >= this.delay; }
  live(age) { return age - this.delay >= CFG.spear.warn; }
  world(age) {
    const S = CFG.spear, d = Math.max(0, age - this.delay - S.warn) * S.speed, c = Math.cos(this.a), s = Math.sin(this.a);
    return [[this.x + c * d, this.y + s * d, this.x + c * (d + S.length), this.y + s * (d + S.length), S.radius, S.radius]];
  }
  update(game) {
    this.age++;
    this.segs = this.world(this.age);
    if (this.age - this.delay === CFG.spear.warn) game.sfx('throw');
    const [x, y] = this.segs[0];
    if (x < -60 || x > W + 60 || y > H + 60 || y < -80) this.alive = false;
  }
  touches(x, y, pad) { return this.live(this.age) && segsTouch(this.segs, x, y, pad); }
}

// A thunderhead: harmless in itself, it only anchors lightning.
export class Cloud {
  constructor({ x, y, fromX = x, vy = 0, ttl = Infinity }) {
    Object.assign(this, { x1: x, y0: y, fromX, vy, ttl });
    this.cloud = true; this.alive = true; this.age = 0; this.x = fromX; this.y = y; this.lit = 0;
  }
  update() {
    this.age++;
    const k = Math.min(1, this.age / 50);
    this.x = this.fromX + (this.x1 - this.fromX) * k * (2 - k);
    this.y = this.y0 + this.vy * this.age;
    if (this.age > this.ttl) this.x += (this.x1 < W / 2 ? -1 : 1) * (this.age - this.ttl) * 1.5;
    if (this.y > H + 40 || this.age > this.ttl + 90) this.alive = false;
  }
  touches() { return false; }
}

export const rectTouch = (r, x, y, pad) => x > r[0] - pad && x < r[2] + pad && y > r[1] - pad && y < r[3] + pad;

export function segsTouch(segs, x, y, pad) {
  for (const s of segs) {
    const dx = s[2] - s[0], dy = s[3] - s[1];
    const k = Math.max(0, Math.min(1, ((x - s[0]) * dx + (y - s[1]) * dy) / (dx * dx + dy * dy || 1)));
    const r = s[4] + (s[5] - s[4]) * k + pad;
    if (r > 0 && (x - s[0] - k * dx) ** 2 + (y - s[1] - k * dy) ** 2 < r * r) return true;
  }
  return false;
}

// A crooked tapering limb with a few twigs, as [x0, y0, x1, y1, r0, r1].
function grow(len, r, seed) {
  const rnd = rng(seed), segs = [], n = 6, tip = r * 0.3;
  let x = -8, y = 0, a = 0;
  for (let i = 0; i < n; i++) {
    a = a * 0.4 + (rnd() - 0.5) * 0.62;
    const L = (len + 8) / n, nx = x + Math.cos(a) * L, ny = y + Math.sin(a) * L;
    segs.push([x, y, nx, ny, r + (tip - r) * i / n, r + (tip - r) * (i + 1) / n]);
    if (i > 0 && i < n) {
      const s = i % 2 ? 1 : -1, ta = a + s * (0.6 + rnd() * 0.5), tl = len * (0.1 + rnd() * 0.12);
      const mx = nx + Math.cos(ta) * tl, my = ny + Math.sin(ta) * tl, tb = ta - s * 0.5;
      segs.push([nx, ny, mx, my, r * 0.42, r * 0.28]);
      segs.push([mx, my, mx + Math.cos(tb) * tl * 0.7, my + Math.sin(tb) * tl * 0.7, r * 0.28, 0.8]);
    }
    x = nx; y = ny;
  }
  return segs;
}
